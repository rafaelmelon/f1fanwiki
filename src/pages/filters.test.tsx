import { describe, it, expect, afterEach, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Circuits from "./Circuits";
import Greatest from "./Greatest";
import { getAllCircuits, getCurrentCircuitIds } from "@/lib/api";

vi.mock("@/lib/api");
vi.mock("@/lib/wikipedia", () => ({ getDriverImageUrl: async () => null }));

const circuit = (circuitId: string, circuitName: string, country: string) => ({
  circuitId,
  circuitName,
  url: "",
  Location: { lat: "1", long: "2", locality: "City", country },
});

async function choose(filter: string, option: string) {
  const user = userEvent.setup();
  await user.click(screen.getByRole("combobox", { name: filter }));
  await user.click(screen.getByRole("option", { name: option }));
}

describe("page filters", () => {
  afterEach(cleanup);

  it("AC-FONE-011 Circuits: tells current circuits from historic ones", async () => {
    vi.mocked(getAllCircuits).mockResolvedValue([
      circuit("monza", "Monza", "Italy"),
      circuit("imola", "Imola", "Italy"),
      circuit("spa", "Spa", "Belgium"),
    ]);
    vi.mocked(getCurrentCircuitIds).mockResolvedValue(new Set(["monza", "spa"]));
    render(<Circuits />, { wrapper: MemoryRouter });
    await screen.findByText("Imola");
    expect(screen.getByRole("link", { name: "Imola" })).toHaveAttribute("href", "/circuit/imola");

    await choose("Status", "Historic (No Longer Used)");
    expect(screen.getByText("Imola")).toBeInTheDocument();
    expect(screen.queryByText("Monza")).toBeNull();

    await choose("Country", "Belgium");
    expect(screen.getByText("No circuits match the current filters.")).toBeInTheDocument();
  });

  it("AC-FONE-011 Greatest: filters by era and starts with the most titles", async () => {
    render(<Greatest />, { wrapper: MemoryRouter });
    expect(screen.getAllByRole("link")[0]).toHaveTextContent("Lewis Hamilton");

    await choose("Era", "1950s");

    expect(screen.getAllByRole("link").map((l) => l.textContent)).toEqual([
      "Juan Manuel Fangio",
      "Alberto Ascari",
      "Nino Farina",
      "Mike Hawthorn",
    ]);
  });
});

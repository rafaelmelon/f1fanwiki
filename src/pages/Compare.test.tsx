import { describe, it, expect, afterEach, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Compare from "./Compare";
import { invalidateCache } from "@/lib/api";
import { getPinnedDrivers } from "@/lib/favorites";

vi.mock("@/lib/favorites");

const TOTALS: Record<string, number> = {
  "clark/results": 72,
  "clark/results/1": 25,
  "clark/results/2": 1,
  "clark/results/3": 6,
  "clark/grid/1/results": 33,
  "rookie/results": 0,
};

describe("Compare", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    invalidateCache("/");
  });

  it("AC-FONE-043 shows poles and win percentage, even without races", async () => {
    vi.mocked(getPinnedDrivers).mockReturnValue(
      ["clark", "rookie"].map((id) => ({
        driverId: id,
        givenName: id,
        familyName: "Driver",
        nationality: "British",
        url: "",
      }))
    );
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const path = /\/drivers\/(.+)\.json/.exec(url)![1];
        const MRData = { total: `${TOTALS[path] ?? 0}`, SeasonTable: { Seasons: [] } };
        return { ok: true, json: async () => ({ MRData }) };
      })
    );
    render(<Compare />, { wrapper: MemoryRouter });

    const row = (name: string) => screen.getByRole("cell", { name }).closest("tr")!;
    expect(await screen.findByText("34.7%")).toBeInTheDocument();
    expect(await within(row("Win %")).findByText("0.0%")).toBeInTheDocument();
    expect(row("Poles")).toHaveTextContent("Poles330");
  });
});

import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SeasonPoints from "./SeasonPoints";
import { getScoringRaces } from "@/lib/season-points";
import type { DriverStanding, RaceResult } from "@/lib/types";

vi.mock("@/lib/season-points", async (original) => ({
  ...(await original<typeof import("@/lib/season-points")>()),
  getScoringRaces: vi.fn(),
}));

const senna = { driverId: "senna", givenName: "Ayrton", familyName: "Senna" };
const prost = { driverId: "prost", givenName: "Alain", familyName: "Prost" };
const race = (round: string, raceName: string, sennaPoints: string, prostPoints: string) => ({
  round,
  raceName,
  Results: [
    { points: sennaPoints, Driver: senna },
    { points: prostPoints, Driver: prost },
  ] as RaceResult[],
});
const standings = (sennaPoints: string, prostPoints: string) =>
  [
    { Driver: senna, points: sennaPoints },
    { Driver: prost, points: prostPoints },
  ] as DriverStanding[];

const readout = () => screen.getAllByRole("listitem").map((item) => item.textContent);

describe("points chart", () => {
  beforeEach(() => {
    vi.mocked(getScoringRaces).mockResolvedValue([
      race("1", "Brazilian Grand Prix", "0", "9"),
      race("2", "San Marino Grand Prix", "9", "6"),
    ]);
  });
  afterEach(cleanup);

  it("AC-FONE-042 moves through the season with the keyboard", async () => {
    render(<SeasonPoints year="1995" standings={standings("9", "15")} />);
    const slider = await screen.findByRole("slider", { name: "Round" });
    expect(readout()).toEqual(["Ayrton Senna9", "Alain Prost15"]);

    slider.focus();
    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");

    expect(readout()).toEqual(["Ayrton Senna0", "Alain Prost9"]);
    expect(slider).toHaveAttribute(
      "aria-valuetext",
      "Brazilian Grand Prix: Ayrton Senna 0, Alain Prost 9"
    );
    await userEvent.keyboard("{End}{ArrowRight}");
    expect(readout()).toEqual(["Ayrton Senna9", "Alain Prost15"]);
  });

  it("AC-FONE-042 offers the same figures as a table", async () => {
    render(<SeasonPoints year="1995" standings={standings("9", "15")} />);
    await userEvent.click(await screen.findByRole("button", { name: "Show table" }));

    const rows = screen.getAllByRole("row").map((row) =>
      within(row).queryAllByRole("cell").map((cell) => cell.textContent)
    );
    expect(rows.slice(1)).toEqual([
      ["1", "Brazilian Grand Prix", "0", "9"],
      ["2", "San Marino Grand Prix", "9", "15"],
    ]);
  });

  it("AC-FONE-041 explains why the standings differ, only when they do", async () => {
    const { rerender } = render(<SeasonPoints year="1988" standings={standings("9", "11")} />);
    expect(
      await screen.findByText(/The official standings differ: Prost 11\. Until 1990 only/)
    ).toBeInTheDocument();

    rerender(<SeasonPoints year="1988" standings={standings("9", "15")} />);
    expect(screen.queryByText(/standings differ/)).toBeNull();
  });

  it("AC-FONE-040 shows an error when the request fails", async () => {
    vi.mocked(getScoringRaces).mockRejectedValue(new Error("API error: 500"));
    render(<SeasonPoints year="1995" standings={standings("9", "15")} />);

    expect(await screen.findByRole("alert")).toHaveTextContent("API error: 500");
  });
});

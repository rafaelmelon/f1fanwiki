import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Drivers from "./Drivers";
import { getAllDrivers, getCurrentDriverIds } from "@/lib/api";

vi.mock("@/lib/api");

const driver = (driverId: string, givenName: string, familyName: string, nationality: string) => ({
  driverId,
  givenName,
  familyName,
  nationality,
  dateOfBirth: "1990-01-01",
  url: "",
});

const names = () =>
  within(screen.getByRole("table"))
    .getAllByRole("link")
    .map((l) => l.textContent);

describe("Drivers", () => {
  beforeEach(async () => {
    vi.mocked(getAllDrivers).mockResolvedValue([
      driver("alonso", "Fernando", "Alonso", "Spanish"),
      driver("hill", "Graham", "Hill", "British"),
      driver("norris", "Lando", "Norris", "British"),
      driver("sainz", "Carlos", "Sainz", "Spanish"),
    ]);
    vi.mocked(getCurrentDriverIds).mockResolvedValue(new Set(["alonso", "norris", "sainz"]));
    render(<Drivers />, { wrapper: MemoryRouter });
    await screen.findByRole("table");
  });

  afterEach(cleanup);

  it("AC-FONE-012 filters with the keyboard alone", async () => {
    const user = userEvent.setup();
    screen.getByRole("combobox", { name: "Nationality" }).focus();
    await user.keyboard("{Enter}");
    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");

    expect(names()).toEqual(["Fernando Alonso", "Carlos Sainz"]);
    expect(screen.getByRole("status")).toHaveTextContent("2 drivers found (filtered from 4)");
  });

  it("AC-FONE-011 combines filters and clears them", async () => {
    const user = userEvent.setup();
    await user.click(screen.getByRole("combobox", { name: "Status" }));
    await user.click(screen.getByRole("option", { name: "World Champions" }));
    expect(names()).toEqual(["Fernando Alonso", "Graham Hill", "Lando Norris"]);

    await user.type(screen.getByRole("searchbox"), "graham hill");
    expect(names()).toEqual(["Graham Hill"]);

    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(names()).toHaveLength(4);
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
  });

  it("AC-FONE-011 reverses the order from the column header", async () => {
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Name" }));

    expect(names()).toEqual(["Carlos Sainz", "Lando Norris", "Graham Hill", "Fernando Alonso"]);
    expect(screen.getByRole("columnheader", { name: "Name" })).toHaveAttribute(
      "aria-sort",
      "descending"
    );
  });
});

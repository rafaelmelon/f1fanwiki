import { describe, it, expect, afterEach } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import Navbar from "./Navbar";

function Path() {
  return <output>{useLocation().pathname}</output>;
}

async function openMenu() {
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <Navbar />
      <Path />
    </MemoryRouter>
  );
  const trigger = screen.getByRole("button", { name: "Open menu" });
  trigger.focus();
  await user.keyboard("{Enter}");
  return { user, trigger, menu: screen.getByRole("dialog", { name: "Menu" }) };
}

describe("mobile menu", () => {
  afterEach(cleanup);

  it("AC-FONE-012 closes with Escape and gives focus back to its button", async () => {
    const { user, trigger, menu } = await openMenu();
    expect(menu).toContainElement(document.activeElement as HTMLElement);

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it("AC-FONE-012 goes to the chosen page and closes", async () => {
    const { user, menu } = await openMenu();

    await user.click(within(menu).getByRole("link", { name: "Drivers" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("/drivers");
  });
});

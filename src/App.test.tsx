import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import App from "./App";

describe("App", () => {
  it("AC-FONE-044 credits the data source and its licence on every page", () => {
    render(
      <MemoryRouter>
        <Routes>
          <Route element={<App />}>
            <Route index element={<p>Any page</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText("Any page")).toBeInTheDocument();
    const links = within(screen.getByRole("contentinfo")).getAllByRole("link");
    expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["Jolpica F1 API", "https://github.com/jolpica/jolpica-f1"],
      ["CC BY-NC-SA 4.0", "https://creativecommons.org/licenses/by-nc-sa/4.0/"],
      ["Wikipedia", "https://en.wikipedia.org"],
    ]);
  });
});

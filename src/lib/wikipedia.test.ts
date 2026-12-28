import { describe, it, expect, afterEach, vi } from "vitest";
import { getDriverImageUrl } from "./wikipedia";
import { GREATEST_DRIVERS, wikipediaUrl } from "./greatest";

const PREFIX = "https://en.wikipedia.org/api/rest_v1/page/summary/";

describe("driver photos", () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ["already encoded", "http://en.wikipedia.org/wiki/Kimi_R%C3%A4ikk%C3%B6nen"],
    ["plain accents", "https://en.wikipedia.org/wiki/Kimi_Räikkönen"],
  ])("AC-FONE-005 encodes the name once when it is %s", async (_, url) => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ thumbnail: { source: "photo.jpg" } }),
    });
    vi.stubGlobal("fetch", fetchMock);

    expect(await getDriverImageUrl(url)).toBe("photo.jpg");
    expect(fetchMock).toHaveBeenCalledWith(`${PREFIX}Kimi_R%C3%A4ikk%C3%B6nen`);
  });

  it("AC-FONE-005 returns no photo for a malformed address", async () => {
    vi.stubGlobal("fetch", vi.fn());
    expect(await getDriverImageUrl("https://en.wikipedia.org/wiki/%E0%A4%A")).toBeNull();
  });

  it("AC-FONE-005 points Alan Jones to the racing driver", () => {
    const jones = GREATEST_DRIVERS.find((d) => d.driverId === "jones")!;
    expect(wikipediaUrl(jones)).toBe(
      "https://en.wikipedia.org/wiki/Alan_Jones_(racing_driver)"
    );
  });
});

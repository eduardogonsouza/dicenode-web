import { describe, expect, it } from "vitest";
import { cacheKeyFor } from "@/utils/archive/cacheKey";

const collection = ["archive", "creatures"] as const;

describe("cacheKeyFor", () => {
  it("keeps collection items in the collection list", () => {
    expect(cacheKeyFor({ campaignId: null }, collection)).toBe(collection);
  });

  it("sends a campaign copy to its campaign, never to the collection", () => {
    expect(cacheKeyFor({ campaignId: "c1" }, collection)).toEqual(["archive", "campaign", "c1"]);
  });
});

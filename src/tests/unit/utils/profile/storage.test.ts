import { describe, expect, it } from "vitest";
import { storageSummary } from "@/utils/profile/storage";

describe("storageSummary", () => {
  it("never shows a full meter while space is left", () => {
    const summary = storageSummary({ usedBytes: 996, quotaBytes: 1000 });
    expect(summary.percent).toBe(99);
    expect(summary.free).toBe("1% livre");
  });
});

import { describe, expect, it } from "vitest";
import { providerLogo } from "@/screens/Settings/components/ProviderMark";

describe("provider logos", () => {
  it("never invents a logo when the official file is not in src/assets/brands", () => {
    for (const provider of ["google", "discord"] as const) {
      const url = providerLogo(provider);
      expect(url === null || url.includes(provider)).toBe(true);
    }
  });
});

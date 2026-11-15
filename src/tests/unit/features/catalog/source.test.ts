import { describe, expect, it } from "vitest";
import type { CatalogEntry } from "@/types/ordem";
import { kindsFor } from "@/utils/catalog/kinds";
import { bySource, firstHomebrewKind, readSource } from "@/utils/catalog/source";

const entry = (kind: string, slug: string, campaignId: string | null): CatalogEntry => ({
  id: slug,
  kind,
  slug,
  name: slug,
  source: campaignId ? "campanha" : "base",
  ownerId: null,
  campaignId,
  data: {},
});

const faca = entry("weapon", "faca", null);
const lanca = entry("weapon", "lanca", "c1");
const eco = entry("ritual", "eco", "c1");

describe("bySource", () => {
  it("keeps only homebrew or everything", () => {
    expect(bySource([faca, lanca], "homebrew")).toEqual([lanca]);
    expect(bySource([faca, lanca], "tudo")).toEqual([faca, lanca]);
  });
});

describe("readSource", () => {
  it("reads the source from the address", () => {
    expect(readSource(new URLSearchParams("fonte=homebrew"))).toBe("homebrew");
    expect(readSource(new URLSearchParams("fonte=livro"))).toBe("tudo");
  });
});

describe("firstHomebrewKind", () => {
  it("lands the homebrew shortcut on the first kind that has homebrew", () => {
    expect(firstHomebrewKind([faca, eco]).path).toBe("rituais");
    expect(firstHomebrewKind([faca]).path).toBe("armas");
  });
});

describe("kindsFor", () => {
  it("adds Itens after Armas only with a campaign", () => {
    expect(kindsFor(false).some((kind) => kind.kind === "item")).toBe(false);
    const paths = kindsFor(true).map((kind) => kind.path);
    expect(paths.indexOf("itens")).toBe(paths.indexOf("armas") + 1);
  });
});

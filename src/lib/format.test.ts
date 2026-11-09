import { describe, expect, it } from "vitest";
import { formatRelative } from "./format";

const NOW = Date.parse("2026-11-08T12:00:00Z");
const ago = (ms: number) => new Date(NOW - ms).toISOString();

describe("formatRelative", () => {
  it("says it just happened for the last minute", () => {
    expect(formatRelative(ago(20_000), NOW)).toBe("agora há pouco");
  });

  it("picks the largest unit that fits", () => {
    expect(formatRelative(ago(3 * 60 * 60 * 1_000), NOW)).toBe("há 3 horas");
    expect(formatRelative(ago(24 * 60 * 60 * 1_000), NOW)).toBe("ontem");
    expect(formatRelative(ago(15 * 24 * 60 * 60 * 1_000), NOW)).toBe("há 2 semanas");
  });
});

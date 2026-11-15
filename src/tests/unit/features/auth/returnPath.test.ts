import { describe, expect, it } from "vitest";
import { HOME_PATH, readPendingInvite, safeReturnPath } from "@/utils/auth/returnPath";

const TOKEN = "a".repeat(64);
const NOW = 1_800_000_000_000;

describe("safeReturnPath", () => {
  it("keeps an internal path with its query and hash", () => {
    expect(safeReturnPath("/campanhas/42?aba=mesas#topo")).toBe("/campanhas/42?aba=mesas#topo");
  });

  it.each([
    ["an absolute URL", "https://evil.example/x"],
    ["a protocol-relative URL", "//evil.example"],
    ["an encoded protocol-relative URL", "/%2F%2Fevil.example"],
    ["a backslash", "/\\evil.example"],
    ["a control character", "/campanhas\n"],
    ["malformed encoding", "/%E0%A4%A"],
    ["the entry page", "/"],
    ["an auth page", "/auth/callback?code=x"],
    ["something that is not a string", 42],
  ])("falls back on %s", (_, candidate) => {
    expect(safeReturnPath(candidate)).toBe(HOME_PATH);
  });
});

describe("readPendingInvite", () => {
  const stored = (savedAt: number, token = TOKEN) => JSON.stringify({ token, savedAt });

  it("drops an invite older than a day", () => {
    expect(readPendingInvite(stored(NOW - 25 * 60 * 60 * 1_000), NOW)).toBeNull();
  });
});

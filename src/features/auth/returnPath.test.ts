import { describe, expect, it } from "vitest";
import { HOME_PATH, readFromState, readPendingInvite, safeReturnPath } from "./returnPath";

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

  it("uses the fallback it is given", () => {
    expect(safeReturnPath(undefined, "/convite/x")).toBe("/convite/x");
  });
});

describe("readPendingInvite", () => {
  const stored = (savedAt: number, token = TOKEN) => JSON.stringify({ token, savedAt });

  it("returns a fresh invite token", () => {
    expect(readPendingInvite(stored(NOW - 1_000), NOW)).toBe(TOKEN);
  });

  it("drops an invite older than a day", () => {
    expect(readPendingInvite(stored(NOW - 25 * 60 * 60 * 1_000), NOW)).toBeNull();
  });

  it("drops an invite saved in the future", () => {
    expect(readPendingInvite(stored(NOW + 5 * 60 * 1_000), NOW)).toBeNull();
  });

  it("drops malformed tokens and garbage", () => {
    expect(readPendingInvite(stored(NOW, "not-a-token"), NOW)).toBeNull();
    expect(readPendingInvite("{", NOW)).toBeNull();
    expect(readPendingInvite(null, NOW)).toBeNull();
  });
});

describe("readFromState", () => {
  it("reads the path a guard stored", () => {
    expect(readFromState({ from: "/campanhas" })).toBe("/campanhas");
    expect(readFromState(null)).toBeUndefined();
  });
});

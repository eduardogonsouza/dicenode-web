import { describe, expect, it } from "vitest";
import { accountSummary } from "@/utils/shell/accountSummary";

const campaign = (id: string, role: "master" | "player") => ({
  id,
  name: id,
  role,
  players: 3,
  shared: true,
});

describe("accountSummary", () => {
  it("counts campaigns by role and lists the roles master first", () =>
    expect(
      accountSummary(
        [campaign("a", "player"), campaign("b", "master"), campaign("c", "master")],
        41,
      ),
    ).toEqual({ mastered: 2, played: 1, naturalTwenties: 41, roles: ["master", "player"] }));

  it("lists only the roles the person has", () =>
    expect(accountSummary([campaign("a", "player")], 0).roles).toEqual(["player"]));

  it("falls back to zeros when the profile is missing", () =>
    expect(accountSummary(undefined, undefined)).toEqual({
      mastered: 0,
      played: 0,
      naturalTwenties: 0,
      roles: [],
    }));
});

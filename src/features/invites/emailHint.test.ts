import { describe, expect, it } from "vitest";
import { matchesEmailHint } from "./emailHint";

describe("matchesEmailHint", () => {
  it("accepts the account the invite was sent to, ignoring case", () => {
    expect(matchesEmailHint("Luiza@Example.com", "lu***@example.com")).toBe(true);
    expect(matchesEmailHint("li@example.com", "l***@example.com")).toBe(true);
  });

  it("flags another account", () => {
    expect(matchesEmailHint("mestre@example.com", "lu***@example.com")).toBe(false);
    expect(matchesEmailHint("luiza@outro.com", "lu***@example.com")).toBe(false);
  });

  it("does not guess when the hint carries no mask", () => {
    expect(matchesEmailHint("qualquer@example.com", "***")).toBe(true);
  });
});

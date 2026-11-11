import { describe, expect, it } from "vitest";
import { keyLabel } from "./keys";

describe("keyLabel", () => {
  it("mantém Ctrl fora do Mac", () => {
    expect(keyLabel("Ctrl+Shift+Z", false)).toBe("Ctrl+Shift+Z");
  });

  it("usa os símbolos do Mac", () => {
    expect(keyLabel("Ctrl+Shift+Z", true)).toBe("⌘⇧Z");
    expect(keyLabel("Ctrl+K", true)).toBe("⌘K");
    expect(keyLabel("F", true)).toBe("F");
  });
});

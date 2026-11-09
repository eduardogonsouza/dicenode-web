import { describe, expect, it } from "vitest";
import { matchShortcut } from "./shortcuts";

const press = (key: string, modifiers: Partial<KeyboardEvent> = {}) =>
  matchShortcut({
    key,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    altKey: false,
    ...modifiers,
  });

describe("editor shortcuts", () => {
  it("switches tools by letter, in either case", () => {
    expect(press("f")).toEqual({ type: "tool", tool: "fog" });
    expect(press("F", { shiftKey: true })).toEqual({ type: "tool", tool: "fog" });
  });

  it("tells undo from redo by the shift key", () => {
    expect(press("z", { ctrlKey: true })).toEqual({ type: "undo" });
    expect(press("Z", { ctrlKey: true, shiftKey: true })).toEqual({ type: "redo" });
    expect(press("y", { metaKey: true })).toEqual({ type: "redo" });
  });

  it("leaves the browser's own shortcuts alone", () => {
    expect(press("f", { ctrlKey: true })).toBeNull();
    expect(press("z", { altKey: true })).toBeNull();
  });
});

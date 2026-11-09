import { useEffect, useEffectEvent } from "react";
import { TOOLS } from "@/features/tabletop/shell/ToolRail";
import type { EditorAction } from "@/types/editor";

interface Shortcut {
  key: string;
  mod?: boolean;
  shift?: boolean;
  action: EditorAction;
}

const NUDGE = 1;

export const SHORTCUTS: readonly Shortcut[] = [
  ...TOOLS.map(({ id, shortcut }) => ({
    key: shortcut.toLowerCase(),
    action: { type: "tool", tool: id } as const,
  })),
  { key: "z", mod: true, action: { type: "undo" } },
  { key: "z", mod: true, shift: true, action: { type: "redo" } },
  { key: "y", mod: true, action: { type: "redo" } },
  { key: "delete", action: { type: "delete" } },
  { key: "backspace", action: { type: "delete" } },
  { key: "arrowup", action: { type: "nudge", dx: 0, dy: -NUDGE } },
  { key: "arrowdown", action: { type: "nudge", dx: 0, dy: NUDGE } },
  { key: "arrowleft", action: { type: "nudge", dx: -NUDGE, dy: 0 } },
  { key: "arrowright", action: { type: "nudge", dx: NUDGE, dy: 0 } },
  { key: "escape", action: { type: "escape" } },
  { key: "+", action: { type: "zoom", factor: 1.25 } },
  { key: "=", action: { type: "zoom", factor: 1.25 } },
  { key: "-", action: { type: "zoom", factor: 0.8 } },
  { key: "0", action: { type: "resetView" } },
];

function isTyping(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  );
}

export function matchShortcut(
  event: Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "shiftKey" | "altKey">,
) {
  if (event.altKey) {
    return null;
  }
  const key = event.key.toLowerCase();
  const mod = event.ctrlKey || event.metaKey;
  const found = SHORTCUTS.find(
    (shortcut) =>
      shortcut.key === key &&
      Boolean(shortcut.mod) === mod &&
      (!shortcut.mod || Boolean(shortcut.shift) === event.shiftKey),
  );
  return found?.action ?? null;
}

export function useEditorShortcuts(onAction: (action: EditorAction) => void) {
  const handle = useEffectEvent((event: KeyboardEvent) => {
    if (isTyping(event.target)) {
      return;
    }
    const action = matchShortcut(event);
    if (action) {
      event.preventDefault();
      onAction(action);
    }
  });
  useEffect(() => {
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, []);
}

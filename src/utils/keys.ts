import type { KeyboardEvent } from "react";

export function isConfirmingEnter(event: KeyboardEvent): boolean {
  return event.key === "Enter" && !event.nativeEvent.isComposing && event.keyCode !== 229;
}

const UNTYPED_INPUTS = new Set([
  "button",
  "checkbox",
  "color",
  "file",
  "image",
  "radio",
  "range",
  "reset",
  "submit",
]);

interface TypingTarget {
  tagName: string;
  type?: string;
  isContentEditable?: boolean;
}

export function takesTyping({ tagName, type, isContentEditable }: TypingTarget): boolean {
  if (isContentEditable || tagName === "TEXTAREA" || tagName === "SELECT") {
    return true;
  }
  return tagName === "INPUT" && !UNTYPED_INPUTS.has(type ?? "text");
}

const IS_MAC = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent);

export function keyLabel(keys: string, mac = IS_MAC) {
  return mac ? keys.replaceAll("Ctrl+", "⌘").replaceAll("Shift+", "⇧") : keys;
}

const STEPS: Record<string, (current: number, last: number) => number> = {
  ArrowDown: (current, last) => Math.min(current + 1, last),
  ArrowUp: (current) => Math.max(current - 1, 0),
  Home: () => 0,
  End: (_, last) => last,
};

export function nextListIndex(key: string, current: number, length: number): number | null {
  const step = STEPS[key];
  if (!step || length === 0) {
    return null;
  }
  return step(current < 0 ? -1 : current, length - 1);
}

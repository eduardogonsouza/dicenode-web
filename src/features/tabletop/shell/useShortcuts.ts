import { useEffect } from "react";
import type { ToolId } from "@/types/editor";
import { TOOLS } from "./ToolRail";

function isTyping(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  );
}

export function useShortcuts(onTool: (tool: ToolId) => void, onEscape: () => void) {
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || isTyping(event.target)) {
        return;
      }
      if (event.key === "Escape") {
        onEscape();
        return;
      }
      const tool = TOOLS.find(({ shortcut }) => shortcut === event.key.toUpperCase());
      if (tool) {
        onTool(tool.id);
      }
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [onTool, onEscape]);
}

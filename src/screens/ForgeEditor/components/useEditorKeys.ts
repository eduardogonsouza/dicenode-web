import { useEffect } from "react";
import { TOOLS } from "@/utils/forge/editor/tools";
import type { EditorEngine } from "@/utils/forge/editor/engine";
import type { EditorCommand } from "@/types/forge";

export type UiCommand = "importImage" | "save" | "togglePanels";

const typing = () => {
  const element = document.activeElement;
  return (
    element instanceof HTMLElement &&
    (element.matches("input, select, textarea") || element.isContentEditable)
  );
};

const editingText = (engine: EditorEngine) =>
  document.activeElement instanceof HTMLTextAreaElement &&
  engine.getState().selection?.kind === "text";

export function useEditorKeys(
  engine: EditorEngine | null,
  enabled: boolean,
  onUi: (command: UiCommand) => void,
) {
  useEffect(() => {
    if (!engine || !enabled) return;
    const run = (id: EditorCommand) => engine.command(id);

    const keydown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || typing() || editingText(engine)) return;
      if (document.querySelector("[role='menu'], [role='alertdialog']")) return;
      const control =
        document.activeElement instanceof Element &&
        document.activeElement.closest("button, a, [role='tab']");
      if (
        control &&
        (event.key === " " ||
          event.key === "Enter" ||
          event.key === "Tab" ||
          event.key.startsWith("Arrow"))
      ) {
        return;
      }
      const mod = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();
      if (mod && event.shiftKey && key === "z") {
        event.preventDefault();
        run("redo");
        return;
      }
      if (mod && (event.key === "]" || event.key === "}")) {
        event.preventDefault();
        run(event.shiftKey ? "toFront" : "forward");
        return;
      }
      if (mod && (event.key === "[" || event.key === "{")) {
        event.preventDefault();
        run(event.shiftKey ? "toBack" : "backward");
        return;
      }
      if (mod) {
        const map: Record<string, EditorCommand | UiCommand> = {
          z: "undo",
          y: "redo",
          d: "duplicate",
          a: "selectAll",
          o: "importImage",
          s: "save",
          "0": "fit",
          "1": "actual",
        };
        const command = map[key];
        if (!command) return;
        event.preventDefault();
        if (command === "importImage" || command === "save" || command === "togglePanels")
          onUi(command);
        else run(command);
        return;
      }
      if (event.altKey) return;
      const state = engine.getState();
      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        run("remove");
        return;
      }
      if (event.key === "Escape") {
        run(state.tool === "crop" ? "cancelCrop" : "deselect");
        return;
      }
      if (event.key === "Enter" && state.tool === "crop") {
        run("applyCrop");
        return;
      }
      if (event.key === "Tab") {
        event.preventDefault();
        onUi("togglePanels");
        return;
      }
      if (event.key === "+" || event.key === "=") {
        run("zoomIn");
        return;
      }
      if (event.key === "-") {
        run("zoomOut");
        return;
      }
      if (event.key === " ") {
        event.preventDefault();
        engine.setSpace(true);
        return;
      }
      if (event.key.startsWith("Arrow") && state.selection) {
        event.preventDefault();
        const step = event.shiftKey ? 10 : 1;
        engine.nudge(
          event.key === "ArrowRight" ? step : event.key === "ArrowLeft" ? -step : 0,
          event.key === "ArrowDown" ? step : event.key === "ArrowUp" ? -step : 0,
        );
        return;
      }
      const tool = TOOLS.find((item) => item.key.toLowerCase() === key);
      if (tool) engine.setTool(tool.id);
    };

    const keyup = (event: KeyboardEvent) => {
      if (event.key === " ") engine.setSpace(false);
    };

    const blur = () => engine.setSpace(false);

    window.addEventListener("keydown", keydown);
    window.addEventListener("keyup", keyup);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", keyup);
      window.removeEventListener("blur", blur);
    };
  }, [engine, enabled, onUi]);
}

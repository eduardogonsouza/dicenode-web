import { useEffect, useRef } from "react";
import { useKeyboardInset } from "@/hooks/browser";
import type { EditorEngine } from "@/utils/forge/editor/engine";
import type { EditorState } from "@/types/forge";
import { AddDock, type AddKind } from "./AddDock";
import { QuickBar } from "./QuickBar";

const HEADER_BOTTOM = 73;
const TEXT_GAP = 12;

interface SimpleToolsProps {
  engine: EditorEngine;
  state: EditorState;
  onImage: () => void;
}

export function SimpleTools({ engine, state, onImage }: SimpleToolsProps) {
  const foot = useRef<HTMLDivElement>(null);
  const keyboard = useKeyboardInset();
  const brushing = state.tool === "brush";
  const text = state.selection?.kind === "text" ? state.selection : null;

  useEffect(() => {
    const box = engine.getLive().selectionBox;
    if (!keyboard || !box || !foot.current) return;
    const covered = box.bottom + TEXT_GAP - foot.current.getBoundingClientRect().top;
    const shift = Math.min(covered, box.top - HEADER_BOTTOM);
    if (shift <= 0) return;
    engine.panBy(0, -shift);
    return () => engine.panBy(0, shift);
  }, [engine, keyboard]);

  const add = (kind: AddKind) => {
    if (kind === "text") engine.command("newText");
    if (kind === "image") onImage();
    if (kind === "shape") engine.addShape();
    if (kind === "brush") engine.setTool(brushing ? "select" : "brush");
    if (kind === "stamp") void engine.addStamp();
  };

  return (
    <div
      ref={foot}
      className="[--foot:14px] absolute inset-x-3 z-5 grid justify-items-center gap-2 pointer-events-none md:[--foot:18px] md:inset-x-4 [&>*]:pointer-events-auto"
      style={{ bottom: `calc(${keyboard}px + max(var(--foot), env(safe-area-inset-bottom)))` }}
    >
      {text ? (
        <QuickBar
          engine={engine}
          selection={text}
          name={state.layers.find(({ selected }) => selected)?.name ?? "Texto"}
        />
      ) : (
        <p
          className="grid place-items-center max-w-[60ch] min-h-12 m-0 px-3 [font:400_var(--text-md)/1.4_var(--font-sans)] text-muted text-center bg-bg/90 rounded-md"
          role="status"
        >
          {state.hint}
        </p>
      )}
      <AddDock brushing={brushing} onAdd={add} />
    </div>
  );
}

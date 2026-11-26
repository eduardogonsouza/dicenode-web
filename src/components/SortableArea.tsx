import { Accessibility } from "@dnd-kit/dom";
import { DragDropProvider, PointerSensor, type DragEndEvent } from "@dnd-kit/react";
import { isSortable } from "@dnd-kit/react/sortable";
import type { ReactNode } from "react";

interface SortableAreaProps {
  onMove: (from: number, to: number) => void;
  children: ReactNode;
}

function sortedDrop(onMove: SortableAreaProps["onMove"]) {
  return ({ canceled, operation: { source } }: DragEndEvent) => {
    if (!canceled && isSortable(source) && source.initialIndex !== source.index) {
      onMove(source.initialIndex, source.index);
    }
  };
}

export function SortableArea({ onMove, children }: SortableAreaProps) {
  return <DragDropProvider onDragEnd={sortedDrop(onMove)}>{children}</DragDropProvider>;
}

export function PointerSortableArea({ onMove, children }: SortableAreaProps) {
  return (
    <DragDropProvider
      sensors={[PointerSensor]}
      plugins={(defaults) => defaults.filter((plugin) => plugin !== Accessibility)}
      onDragEnd={sortedDrop(onMove)}
    >
      {children}
    </DragDropProvider>
  );
}

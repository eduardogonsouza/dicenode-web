import type { CSSProperties } from "react";
import { elementColor, elementLabel } from "@/utils/ordem/skills";
import type { ResultLine } from "@/utils/catalog/kinds";

const CATALOG_ELEMENT = [
  "[[aria-current=page]_&]:text-inherit inline-flex items-center gap-1.5 font-bold",
  "[color:color-mix(in_oklab,var(--element)_50%,var(--text))] before:[content:''] before:flex-none before:w-2.5 before:h-2.5",
  "before:[background:var(--element)] before:rounded-full",
].join(" ");

export function ElementName({ value }: { value: string }) {
  return (
    <span className={CATALOG_ELEMENT} style={{ "--element": elementColor(value) } as CSSProperties}>
      {elementLabel(value) ?? "Varia"}
    </span>
  );
}

export function EntryLine({ line, className }: { line: ResultLine; className?: string }) {
  if (!line.element && line.parts.length === 0) {
    return null;
  }
  return (
    <span className={className}>
      {line.element && <ElementName value={line.element} />}
      {line.element && line.parts.length > 0 && " · "}
      {line.parts.join(" · ")}
    </span>
  );
}

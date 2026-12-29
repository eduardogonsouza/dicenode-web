import { Fragment, type CSSProperties } from "react";
import { ElementMark } from "@/components/ElementMark";
import { elementColor, elementLabel } from "@/utils/ordem/skills";
import type { ResultLine } from "@/utils/catalog/kinds";

export function ElementName({ value }: { value: string }) {
  return (
    <span
      className="[[aria-current=page]_&]:text-inherit inline-flex items-baseline gap-1 font-bold [color:color-mix(in_oklab,var(--element)_50%,var(--text))]"
      style={{ "--element": elementColor(value) } as CSSProperties}
    >
      <ElementMark element={value} className="size-4 -my-1 translate-y-[2.5px]" />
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
      {line.parts.map((part, index) => (
        <Fragment key={index}>
          {index > 0 && " "}
          <span className="inline-block">
            {part}
            {index < line.parts.length - 1 && " ·"}
          </span>
        </Fragment>
      ))}
    </span>
  );
}

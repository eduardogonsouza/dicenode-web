import type { CSSProperties } from "react";
import { elementColor, elementLabel } from "@/utils/ordem/skills";
import type { ResultLine } from "@/utils/catalog/kinds";
import styles from "@/styles/catalog.module.scss";

export function ElementName({ value }: { value: string }) {
  return (
    <span
      className={styles.catalogElement}
      style={{ "--element": elementColor(value) } as CSSProperties}
    >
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

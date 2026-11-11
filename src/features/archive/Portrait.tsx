import type { CSSProperties } from "react";
import { elementColor } from "@/features/ordem/skills";
import { initials } from "@/features/tabletop/stage/shapes";
import styles from "./Archive.module.css";

interface PortraitProps {
  name: string;
  url: string | undefined;
  element: string | null;
  size: "wall" | "page";
}

export function Portrait({ name, url, element, size }: PortraitProps) {
  const ring = element ? elementColor(element) : "var(--color-chalk)";
  return (
    <span className={styles.portrait} data-size={size} style={{ "--ring": ring } as CSSProperties}>
      {url ? (
        <img src={url} alt="" loading="lazy" draggable={false} />
      ) : (
        <span className={styles.initials}>{initials(name)}</span>
      )}
    </span>
  );
}

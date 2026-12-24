import type { CSSProperties } from "react";
import { elementColor } from "@/utils/ordem/skills";
import { firstLetter } from "@/utils/format";

const ARCHIVE_PORTRAIT = [
  "grid place-items-center overflow-hidden bg-bg data-[size=wall]:h-24 data-[size=wall]:rounded-sm data-[size=page]:w-[132px]",
  "data-[size=page]:h-[132px] data-[size=page]:[border:3px_solid_var(--ring)] data-[size=page]:rounded-full",
  "[&[data-size=wall]::before]:[content:''] [&[data-size=wall]::before]:[grid-area:1/1] [&[data-size=wall]::before]:w-20.5",
  "[&[data-size=wall]::before]:h-20.5 [&[data-size=wall]::before]:[border:3px_solid_var(--ring)]",
  "[&[data-size=wall]::before]:rounded-full [&_img]:[grid-area:1/1] [&_img]:w-full [&_img]:h-full [&_img]:object-cover",
  "[&[data-size=wall]_img]:w-19 [&[data-size=wall]_img]:h-19 [&[data-size=wall]_img]:rounded-full",
].join(" ");

const ARCHIVE_INITIALS =
  "[grid-area:1/1] [font:700_var(--text-nav-title-sm)/1_var(--font-sans)] [color:var(--ring)]";

interface PortraitProps {
  name: string;
  url: string | undefined;
  element: string | null;
  size: "wall" | "page";
}

export function Portrait({ name, url, element, size }: PortraitProps) {
  const ring = element ? elementColor(element) : "var(--text)";
  return (
    <span className={ARCHIVE_PORTRAIT} data-size={size} style={{ "--ring": ring } as CSSProperties}>
      {url ? (
        <img src={url} alt="" loading="lazy" draggable={false} />
      ) : (
        <span className={ARCHIVE_INITIALS}>{firstLetter(name)}</span>
      )}
    </span>
  );
}

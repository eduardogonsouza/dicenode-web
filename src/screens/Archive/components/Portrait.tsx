import type { CSSProperties } from "react";
import { elementColor } from "@/utils/ordem/skills";
import { firstLetter } from "@/utils/format";

interface PortraitProps {
  name: string;
  url: string | undefined;
  element: string | null;
  size: "wall" | "page";
}

export function Portrait({ name, url, element, size }: PortraitProps) {
  return (
    <span
      className="grid flex-none place-items-center overflow-hidden bg-bg border-solid border-(--ring) rounded-full data-[size=wall]:size-[78px] data-[size=wall]:border-4 data-[size=page]:size-[104px] data-[size=page]:border-5 [&_img]:size-full [&_img]:object-cover"
      data-size={size}
      style={{ "--ring": element ? elementColor(element) : "var(--text)" } as CSSProperties}
      aria-hidden="true"
    >
      {url ? (
        <img src={url} alt="" loading="lazy" draggable={false} />
      ) : (
        <span
          className="[font:700_31px/1_var(--font-sans)] data-[size=page]:text-[42px] text-(--ring)"
          data-size={size}
        >
          {firstLetter(name)}
        </span>
      )}
    </span>
  );
}

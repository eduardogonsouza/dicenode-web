import type { CSSProperties, SVGProps } from "react";
import { iconSetOf, useIconSet } from "@/utils/tabletop/stamps/iconSet";

const BASE_SIZE = 24;

interface IconGlyphProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
  name: string;
}

export function IconGlyph({ name, style, ...svg }: IconGlyphProps) {
  const shape = useIconSet(iconSetOf(name))?.get(name);
  const size = shape?.size ?? BASE_SIZE;
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden="true"
      style={{ "--icon-scale": size / BASE_SIZE, ...style } as CSSProperties}
      {...svg}
    >
      {shape && <g dangerouslySetInnerHTML={{ __html: shape.body }} />}
    </svg>
  );
}

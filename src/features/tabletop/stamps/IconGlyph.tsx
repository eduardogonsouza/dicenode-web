import type { SVGProps } from "react";
import { useIconSet } from "./iconSet";

interface IconGlyphProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
  name: string;
}

export function IconGlyph({ name, ...svg }: IconGlyphProps) {
  const body = useIconSet()?.get(name);
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...svg}>
      {body && <g dangerouslySetInnerHTML={{ __html: body }} />}
    </svg>
  );
}

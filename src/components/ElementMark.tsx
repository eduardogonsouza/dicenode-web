import type { CSSProperties } from "react";
import { elementColor } from "@/utils/ordem/skills";

interface Glyph {
  shape?: string;
  line?: string;
}

const GLYPHS: Record<string, Glyph> = {
  sangue: {
    shape:
      "M9 1.5Q8 11 1.5 19Q4.5 10 9 1.5ZM16 1Q14.5 14 6.5 23Q10 12 16 1ZM22.5 4Q21 14 14.5 21.5Q17 12 22.5 4Z",
  },
  morte: {
    line: "M11 12a2 2 0 0 1 4 0a4 4 0 0 1-8 0a6 6 0 0 1 12 0a8 8 0 0 1-16 0a9 9 0 0 1 9-9",
  },
  conhecimento: {
    shape: "M8.4 12a3.6 3.6 0 0 1 7.2 0a3.6 3.6 0 0 1-7.2 0Z",
    line: "M1.5 12Q12 1.5 22.5 12Q12 22.5 1.5 12Z",
  },
  energia: { shape: "M14.5 1L4 13.5H10.5L8 23L20 9.5H13Z" },
  medo: {
    line: "M9 2.5A9.8 9.8 0 0 0 9.5 21.5M15 2.5A9.8 9.8 0 0 1 14.5 21.5M12.5 1.5L10 8L14 12L10.5 16.5L12 22.5",
  },
};

const PLAIN: Glyph = {
  line: "M5 5a10 10 0 0 1 14 0M19 19a10 10 0 0 1-14 0M21.5 9a10 10 0 0 1 0 6M2.5 15a10 10 0 0 1 0-6",
};

interface ElementMarkProps {
  element: string;
  className?: string;
}

export function ElementMark({ element, className = "size-4" }: ElementMarkProps) {
  const { shape, line } = GLYPHS[element] ?? PLAIN;
  return (
    <svg
      className={`flex-none ${className}`}
      viewBox="0 0 24 24"
      style={{ "--element": elementColor(element) } as CSSProperties}
      data-element-mark=""
      aria-hidden="true"
    >
      {shape && (
        <path className="fill-[color-mix(in_oklab,var(--element)_80%,var(--text))]" d={shape} />
      )}
      {line && (
        <path
          className="fill-none stroke-[color-mix(in_oklab,var(--element)_80%,var(--text))] [stroke-width:2.2] [stroke-linecap:round] [stroke-linejoin:round]"
          d={line}
        />
      )}
    </svg>
  );
}

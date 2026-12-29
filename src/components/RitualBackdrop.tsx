import { useMemo } from "react";
import { MARKS_HEIGHT, MARKS_WIDTH, marksOf } from "@/utils/ordem/marks";
import { SIGIL_SIZE, sigilOf, symbolSource } from "@/utils/ordem/sigil";

interface RitualBackdropProps {
  name: string;
  element: string;
  symbol?: string;
}

export function RitualBackdrop({ name, element, symbol }: RitualBackdropProps) {
  const { sigil, marks } = useMemo(() => {
    const drawn = symbol ? symbolSource(symbol) : { name, element };
    return { sigil: sigilOf(drawn.name, drawn.element), marks: marksOf(name, element) };
  }, [name, element, symbol]);
  return (
    <span
      className="absolute inset-0 -z-1 overflow-hidden rounded-[inherit] pointer-events-none text-(--element)"
      aria-hidden="true"
    >
      <svg
        className="absolute top-0 right-0 w-[200px] h-[120px] fill-current opacity-20 in-data-[element=conhecimento]:opacity-12 mask-[linear-gradient(to_bottom_left,#000_25%,transparent_80%)]"
        viewBox={`0 0 ${MARKS_WIDTH} ${MARKS_HEIGHT}`}
      >
        <path d={marks} />
      </svg>
      <svg
        className="absolute -right-14 -bottom-14 size-60 fill-none stroke-current opacity-20 in-data-[element=conhecimento]:opacity-12 -rotate-12 [stroke-linecap:round] mask-[linear-gradient(to_left,#000_30%,transparent_95%)]"
        viewBox={`0 0 ${SIGIL_SIZE} ${SIGIL_SIZE}`}
      >
        <path d={sigil.bold} strokeWidth={0.9} />
        <path d={sigil.fine} strokeWidth={0.4} />
      </svg>
    </span>
  );
}

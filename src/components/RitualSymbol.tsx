import { useMemo } from "react";
import { useAssetUrl } from "@/components/ImageField";
import { SIGIL_SIZE, sigilOf, symbolSource } from "@/utils/ordem/sigil";

interface RitualSymbolProps {
  name: string;
  element: string | null;
  symbol?: string;
  image?: string | null;
  className: string;
}

export function RitualSymbol({ name, element, symbol, image, className }: RitualSymbolProps) {
  const imageUrl = useAssetUrl(symbol ? null : image);
  const sigil = useMemo(() => {
    const drawn = symbol ? symbolSource(symbol) : { name, element };
    return sigilOf(drawn.name, drawn.element);
  }, [name, element, symbol]);
  return (
    <span className={`flex-none ${className}`} data-symbol="" aria-hidden="true">
      {imageUrl ? (
        <img className="block size-full object-cover rounded-sm" src={imageUrl} alt="" />
      ) : (
        <svg
          className="block size-full fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round]"
          viewBox={`0 0 ${SIGIL_SIZE} ${SIGIL_SIZE}`}
        >
          <path d={sigil.bold} strokeWidth={1.6} />
          <path d={sigil.fine} strokeWidth={0.7} />
        </svg>
      )}
    </span>
  );
}

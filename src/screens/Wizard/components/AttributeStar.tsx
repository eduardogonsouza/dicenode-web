import type { CSSProperties, ReactNode } from "react";
import starArt from "@/assets/attribute-star.svg";
import { attributes } from "@/utils/ordem/skills";
import type { AttributeKey } from "@/types/ordem";

interface AttributeStarProps {
  values: Record<AttributeKey, number>;
  roomy?: boolean;
  controls: (key: AttributeKey, label: string, value: ReactNode) => ReactNode;
}

export function AttributeStar({ values, roomy, controls }: AttributeStarProps) {
  return (
    <div
      className="@container relative mx-auto aspect-[636/641] w-[min(100%,400px)] not-in-data-print-sheet:not-data-roomy:max-md:w-[min(100%,300px)] data-roomy:max-md:w-[min(100%,340px)] in-data-print-sheet:w-[62mm] before:absolute before:inset-0 before:bg-text before:[mask:var(--star-art)_center/contain_no-repeat] before:pointer-events-none"
      data-roomy={roomy || undefined}
      style={{ "--star-art": `url(${starArt})` } as CSSProperties}
    >
      {attributes.map((attribute) => (
        <div
          key={attribute.key}
          className="absolute -translate-1/2 [--control-height:max(26px,7.4cqi)] not-in-data-roomy:[--text-attribute:12cqi] in-data-roomy:[--text-attribute:9.5cqi] data-[point=agi]:left-[50.3%] data-[point=agi]:top-[15.8%] data-[point=for]:left-[19.4%] data-[point=for]:top-[36%] data-[point=int]:left-[80.7%] data-[point=int]:top-[36%] data-[point=pre]:left-[28.1%] data-[point=pre]:top-[72.8%] data-[point=vig]:left-[72%] data-[point=vig]:top-[73.1%] [&>span]:gap-[1.2cqi] in-data-roomy:[&_svg]:size-4 not-in-data-roomy:[&_svg]:size-[5cqi] not-in-data-roomy:[&_svg]:stroke-3"
          data-point={attribute.key}
        >
          {controls(
            attribute.key,
            attribute.label,
            <span
              className="min-w-[7cqi] [font:400_var(--text-attribute)/1_var(--font-stencil)] text-center text-text"
              title={attribute.label}
            >
              {values[attribute.key]}
            </span>,
          )}
        </div>
      ))}
    </div>
  );
}

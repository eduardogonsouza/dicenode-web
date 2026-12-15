import type { CSSProperties, ReactNode } from "react";
import starArt from "@/assets/attribute-star.svg";
import { attributes } from "@/utils/ordem/skills";
import type { AttributeKey } from "@/types/ordem";
import styles from "@/styles/characters.module.scss";

interface AttributeStarProps {
  values: Record<AttributeKey, number>;
  controls: (key: AttributeKey, label: string, value: ReactNode) => ReactNode;
}

export function AttributeStar({ values, controls }: AttributeStarProps) {
  return (
    <div
      className={`${styles.charactersStar} max-md:w-[min(100%,300px)]`}
      style={{ "--star-art": `url(${starArt})` } as CSSProperties}
    >
      {attributes.map((attribute) => (
        <div key={attribute.key} className={styles.charactersStarPoint} data-point={attribute.key}>
          {controls(
            attribute.key,
            attribute.label,
            <span className={styles.charactersAttributeValue} title={attribute.label}>
              {values[attribute.key]}
            </span>,
          )}
        </div>
      ))}
    </div>
  );
}

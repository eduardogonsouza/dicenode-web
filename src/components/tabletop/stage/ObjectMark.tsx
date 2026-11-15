import { memo, type KeyboardEvent, type MouseEvent } from "react";
import type { EntityRef, ObjectEntity, Point } from "@/types/tabletop";
import { IconGlyph } from "@/components/tabletop/stamps/IconGlyph";
import { canvasTheme } from "@/utils/tabletop/stage/canvasTheme";
import type { SelectEntity } from "./TokenMark";
import styles from "@/styles/tabletop.module.scss";

interface ObjectMarkProps {
  object: ObjectEntity;
  image: string | null;
  selected: boolean;
  onSelect?: SelectEntity;
}

export function objectTransform(object: Pick<ObjectEntity, "rotation">, { x, y }: Point) {
  return `translate(${x}px, ${y}px) rotate(${object.rotation}deg)`;
}

export const ObjectMark = memo(function ObjectMark({
  object,
  image,
  selected,
  onSelect,
}: ObjectMarkProps) {
  const box = {
    x: -object.width / 2,
    y: -object.height / 2,
    width: object.width,
    height: object.height,
  };
  const interactive = onSelect !== undefined;
  const ref: EntityRef = { kind: "object", id: object.id };
  const selectWithKey = (event: KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect?.(ref, event.shiftKey);
    }
  };

  return (
    <g
      className={interactive ? styles.stageToken : undefined}
      data-object-id={object.id}
      style={{ transform: objectTransform(object, object) }}
      opacity={object.visible ? object.opacity : 0.6}
      {...(interactive && {
        role: "button",
        tabIndex: 0,
        "aria-pressed": selected,
        "aria-label": `${object.name}, objeto${object.visible ? "" : ", oculto"}`,
        onClick: (event: MouseEvent) => {
          event.stopPropagation();
          onSelect(ref, event.shiftKey);
        },
        onKeyDown: selectWithKey,
      })}
    >
      {interactive && <rect className={styles.stageFocusRing} {...box} />}
      <g transform={`scale(${object.mirrorX ? -1 : 1} ${object.mirrorY ? -1 : 1})`}>
        {object.icon ? (
          <>
            <rect {...box} fill="transparent" />
            <IconGlyph name={object.icon} {...box} className={styles.stageStampOutline} />
            <IconGlyph name={object.icon} {...box} style={{ color: object.color }} />
          </>
        ) : image ? (
          <image href={image} {...box} preserveAspectRatio="none" />
        ) : (
          <rect
            {...box}
            fill={canvasTheme.tokenFill}
            stroke={canvasTheme.chalkDim}
            strokeDasharray="8 6"
          />
        )}
      </g>
      {!object.visible && (
        <rect
          {...box}
          fill="none"
          stroke={canvasTheme.chalkDim}
          strokeDasharray="9 7"
          strokeWidth={3}
        />
      )}
      {selected && (
        <rect
          className={styles.stageSelection}
          x={box.x - 8}
          y={box.y - 8}
          width={box.width + 16}
          height={box.height + 16}
        />
      )}
    </g>
  );
});

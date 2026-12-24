import { memo, type KeyboardEvent, type MouseEvent } from "react";
import type { LiveImageStatus } from "@/types/live";
import type { EntityRef, ObjectEntity, Point } from "@/types/tabletop";
import { IconGlyph } from "@/components/IconGlyph";
import { canvasFonts, canvasTheme } from "@/utils/tabletop/stage/canvasTheme";
import type { SelectEntity } from "./TokenMark";

interface ObjectMarkProps {
  object: ObjectEntity;
  image: string | null;
  selected: boolean;
  imageStatus?: LiveImageStatus;
  onSelect?: SelectEntity;
}

export function objectTransform(object: Pick<ObjectEntity, "rotation">, { x, y }: Point) {
  return `translate(${x}px, ${y}px) rotate(${object.rotation}deg)`;
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const SHAPE_STROKE = 4;

function ShapeBody({ object, box }: { object: ObjectEntity; box: Box }) {
  const paint = {
    stroke: object.color,
    strokeWidth: SHAPE_STROKE,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    vectorEffect: "non-scaling-stroke" as const,
  };
  const area = { fill: object.fill ? object.color : "transparent", fillOpacity: 0.3, ...paint };
  const half = box.width / 2;
  const head = Math.min(28, half);
  switch (object.shape) {
    case "ellipse":
      return <ellipse rx={half} ry={box.height / 2} {...area} />;
    case "line":
    case "arrow":
      return (
        <>
          <rect {...box} fill="transparent" />
          <line x1={-half} y1={0} x2={half} y2={0} {...paint} />
          {object.shape === "arrow" && (
            <polyline
              points={`${half - head},${-head * 0.6} ${half},0 ${half - head},${head * 0.6}`}
              fill="none"
              {...paint}
            />
          )}
        </>
      );
    default:
      return <rect {...box} {...area} />;
  }
}

export const ObjectMark = memo(function ObjectMark({
  object,
  image,
  selected,
  imageStatus,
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
      className="group/mark data-interactive:cursor-pointer data-interactive:outline-none data-glide:[transition:transform_120ms_linear]"
      data-interactive={interactive || undefined}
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
      {interactive && (
        <rect
          className="fill-none stroke-brand [stroke-width:4] opacity-0 group-focus-visible/mark:opacity-100"
          {...box}
        />
      )}
      <g transform={`scale(${object.mirrorX ? -1 : 1} ${object.mirrorY ? -1 : 1})`}>
        {object.text ? (
          <>
            <rect {...box} fill="transparent" />
            <text
              textAnchor="middle"
              dominantBaseline="central"
              fill={object.color}
              stroke={canvasTheme.outline}
              strokeWidth={object.height * 0.08}
              paintOrder="stroke"
              fontFamily={canvasFonts.type}
              fontWeight={700}
              fontSize={object.height * 0.75}
              textLength={object.width}
              lengthAdjust="spacingAndGlyphs"
            >
              {object.text}
            </text>
          </>
        ) : object.shape ? (
          <ShapeBody object={object} box={box} />
        ) : object.icon ? (
          <>
            <rect {...box} fill="transparent" />
            <IconGlyph
              name={object.icon}
              {...box}
              data-stamp-outline
              className="text-bg [&_*]:stroke-current [&_*]:[stroke-width:calc(5px*var(--icon-scale,1))] [&_*]:[stroke-linejoin:round]"
            />
            <IconGlyph name={object.icon} {...box} style={{ color: object.color }} />
          </>
        ) : image ? (
          <>
            <image href={image} {...box} preserveAspectRatio="none" />
            {imageStatus === "loading" && (
              <rect
                data-loading
                className="data-loading:motion-reduce:opacity-75 data-loading:motion-safe:in-data-reduce-motion:opacity-75 data-loading:motion-safe:not-in-data-reduce-motion:animate-stage-image"
                {...box}
                fill="none"
                stroke={canvasTheme.chalkDim}
                strokeWidth={3}
                strokeDasharray="10 8"
                pointerEvents="none"
              />
            )}
          </>
        ) : (
          <>
            <rect
              data-loading={imageStatus === "loading" || undefined}
              className="data-loading:motion-reduce:opacity-75 data-loading:motion-safe:in-data-reduce-motion:opacity-75 data-loading:motion-safe:not-in-data-reduce-motion:animate-stage-image"
              {...box}
              fill={canvasTheme.tokenFill}
              stroke={canvasTheme.chalkDim}
              strokeDasharray="8 6"
            />
          </>
        )}
      </g>
      {!object.text && !object.shape && !object.icon && !image && imageStatus === "unavailable" && (
        <text
          textAnchor="middle"
          dominantBaseline="central"
          fill={canvasTheme.chalkDim}
          stroke={canvasTheme.outline}
          strokeWidth={4}
          paintOrder="stroke"
          fontFamily={canvasFonts.type}
          fontWeight={600}
          fontSize={Math.min(18, Math.max(11, object.width * 0.12))}
        >
          Imagem indisponível
        </text>
      )}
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
          className="fill-none stroke-text [stroke-width:2.5] [stroke-dasharray:7_9]"
          x={box.x - 8}
          y={box.y - 8}
          width={box.width + 16}
          height={box.height + 16}
        />
      )}
    </g>
  );
});

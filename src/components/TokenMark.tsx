import { memo, type KeyboardEvent, type MouseEvent } from "react";
import type { EntityRef, Point, TokenEntity } from "@/types/tabletop";
import { canvasFonts, canvasTheme } from "@/utils/tabletop/stage/canvasTheme";
import { initials } from "@/utils/format";
import { isDown } from "@/utils/tabletop/model/dying";
import { ConditionBadges } from "./ConditionBadges";
import styles from "@/styles/tabletop.module.scss";

export type SelectEntity = (ref: EntityRef, additive: boolean) => void;

interface TokenMarkProps {
  token: TokenEntity;
  number: number;
  selected: boolean;
  showHp: boolean;
  circleClip: string;
  auraRadius?: number;
  showConditions?: boolean;
  onSelect?: SelectEntity;
}

interface HpBarProps {
  current: number;
  max: number;
  radius: number;
  color: string;
}

interface FaceProps {
  token: TokenEntity;
  radius: number;
  circleClip: string;
}

export function tokenTransform({ x, y }: Point) {
  return `translate(${x}px, ${y}px)`;
}

function HpBar({ current, max, radius, color }: HpBarProps) {
  const width = radius * 1.6;
  const ratio = max > 0 ? Math.min(Math.max(current / max, 0), 1) : 0;
  return (
    <g transform={`translate(${-width / 2} ${radius + 10})`}>
      <rect width={width} height={7} fill={canvasTheme.track} />
      <rect width={width * ratio} height={7} fill={color} />
    </g>
  );
}

function Ring({ token, radius }: Omit<FaceProps, "circleClip">) {
  const paint = {
    fill: "none",
    stroke: token.color,
    strokeWidth: 4,
    strokeDasharray: token.visible ? undefined : "9 7",
  };
  return token.frame === "square" ? (
    <rect x={-radius} y={-radius} width={radius * 2} height={radius * 2} {...paint} />
  ) : (
    <circle r={radius} {...paint} />
  );
}

function Face({ token, radius, circleClip }: FaceProps) {
  if (!token.imageDataUrl) {
    return (
      <>
        <circle r={radius} fill={canvasTheme.tokenFill} fillOpacity={0.88} />
        <Ring token={{ ...token, frame: "circle" }} radius={radius} />
        <text
          fill={token.color}
          fontFamily={canvasFonts.type}
          fontWeight={700}
          fontSize={radius * 0.66}
          textAnchor="middle"
          dominantBaseline="central"
        >
          {initials(token.name)}
        </text>
      </>
    );
  }
  const flip = `scale(${token.mirrorX ? -1 : 1} ${token.mirrorY ? -1 : 1})`;
  return (
    <g transform={`rotate(${token.rotation}) ${flip}`}>
      <image
        href={token.imageDataUrl}
        x={-radius}
        y={-radius}
        width={radius * 2}
        height={radius * 2}
        preserveAspectRatio="xMidYMid slice"
        clipPath={token.frame === "circle" ? `url(#${circleClip})` : undefined}
      />
      {token.frame !== "none" && <Ring token={token} radius={radius} />}
    </g>
  );
}

export const TokenMark = memo(function TokenMark({
  token,
  number,
  selected,
  showHp,
  circleClip,
  auraRadius = 0,
  showConditions = true,
  onSelect,
}: TokenMarkProps) {
  const radius = token.size / 2;
  const interactive = onSelect !== undefined;
  const ref: EntityRef = { kind: "token", id: token.id };
  const selectWithKey = (event: KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect?.(ref, event.shiftKey);
    }
  };
  const legible = { paintOrder: "stroke", stroke: canvasTheme.outline, strokeWidth: 6 } as const;
  const conditions = token.conditions ?? [];
  const down = isDown(token);

  return (
    <g
      className={interactive ? styles.stageToken : undefined}
      data-token-id={token.id}
      style={{ transform: tokenTransform(token) }}
      opacity={token.visible ? token.opacity : 0.8}
      {...(interactive && {
        role: "button",
        tabIndex: 0,
        "aria-pressed": selected,
        "aria-label": [
          `${token.name}, token ${number}`,
          ...(token.visible ? [] : ["oculto"]),
          ...conditions,
        ].join(", "),
        onClick: (event: MouseEvent) => {
          event.stopPropagation();
          onSelect(ref, event.shiftKey);
        },
        onKeyDown: selectWithKey,
      })}
    >
      <g aria-hidden="true">
        {token.aura && auraRadius > 0 && (
          <circle
            r={auraRadius}
            fill={token.aura.color}
            fillOpacity={0.12}
            stroke={token.aura.color}
            strokeOpacity={0.7}
            strokeWidth={3}
            strokeDasharray="14 10"
            pointerEvents="none"
          />
        )}
        {interactive && <circle className={styles.stageFocusRing} r={radius + 12} />}
        {selected && <circle className={styles.stageSelection} r={radius + 14} />}
        <g className={down ? styles.stageTokenDown : undefined}>
          <Face token={token} radius={radius} circleClip={circleClip} />
        </g>
        {showConditions && <ConditionBadges conditions={conditions} radius={radius} />}
        {showHp && token.hp && (
          <HpBar
            current={token.hp.current}
            max={token.hp.max}
            radius={radius}
            color={token.color}
          />
        )}
        {token.showLabel && (
          <text
            y={radius + 42}
            fill={canvasTheme.chalkDim}
            fontFamily={canvasFonts.type}
            fontWeight={700}
            fontSize={20}
            textAnchor="middle"
            {...legible}
          >
            {token.visible ? token.name : `${token.name} · oculto`}
          </text>
        )}
      </g>
    </g>
  );
});

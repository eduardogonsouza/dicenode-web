import { memo, type KeyboardEvent } from "react";
import type { TokenEntity } from "@/types/tabletop";
import { canvasFonts, canvasTheme } from "./canvasTheme";
import { initials } from "./shapes";
import styles from "./Stage.module.css";

interface TokenMarkProps {
  token: TokenEntity;
  number: number;
  selected: boolean;
  showHp: boolean;
  onSelect?: (tokenId: string) => void;
}

interface HpBarProps {
  current: number;
  max: number;
  radius: number;
  color: string;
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

export const TokenMark = memo(function TokenMark({
  token,
  number,
  selected,
  showHp,
  onSelect,
}: TokenMarkProps) {
  const radius = token.size / 2;
  const interactive = onSelect !== undefined;
  const select = () => onSelect?.(token.id);
  const selectWithKey = (event: KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      select();
    }
  };
  const legible = { paintOrder: "stroke", stroke: canvasTheme.outline, strokeWidth: 6 } as const;

  return (
    <g
      className={interactive ? styles.token : undefined}
      data-token-id={token.id}
      style={{ transform: `translate(${token.x}px, ${token.y}px)` }}
      opacity={token.visible ? token.opacity : 0.8}
      {...(interactive && {
        role: "button",
        tabIndex: 0,
        "aria-pressed": selected,
        "aria-label": `${token.name}, token ${number}${token.visible ? "" : ", oculto"}`,
        onClick: (event) => {
          event.stopPropagation();
          select();
        },
        onKeyDown: selectWithKey,
      })}
    >
      {interactive && <circle className={styles.focusRing} r={radius + 12} />}
      {selected && <circle className={styles.selection} r={radius + 14} />}
      <circle
        r={radius}
        fill={canvasTheme.tokenFill}
        fillOpacity={0.88}
        stroke={token.color}
        strokeWidth={4}
        strokeDasharray={token.visible ? undefined : "9 7"}
      />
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
      <text
        x={radius * 0.82}
        y={-radius * 0.82}
        fill={token.color}
        fontFamily={canvasFonts.stencil}
        fontSize={28}
        {...legible}
      >
        {number}
      </text>
      {showHp && token.hp && (
        <HpBar current={token.hp.current} max={token.hp.max} radius={radius} color={token.color} />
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
  );
});

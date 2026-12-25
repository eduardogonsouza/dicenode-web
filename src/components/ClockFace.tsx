interface ClockFaceProps {
  segments: number;
  filled: number;
  size?: number;
}

const OUTER = 48;
const INNER = 22;
const GAP = 0.05;

function slice(index: number, segments: number) {
  const from = (index / segments) * 2 * Math.PI + GAP;
  const to = ((index + 1) / segments) * 2 * Math.PI - GAP;
  const point = (angle: number, radius: number) =>
    `${(Math.sin(angle) * radius).toFixed(2)} ${(-Math.cos(angle) * radius).toFixed(2)}`;
  return `M${point(from, INNER)}L${point(from, OUTER)}A${OUTER} ${OUTER} 0 0 1 ${point(to, OUTER)}L${point(to, INNER)}A${INNER} ${INNER} 0 0 0 ${point(from, INNER)}Z`;
}

export function ClockFace({ segments, filled, size = 70 }: ClockFaceProps) {
  return (
    <svg
      className="flex-none"
      width={size}
      height={size}
      viewBox="-52 -52 104 104"
      role="img"
      aria-label={`${filled} de ${segments}`}
    >
      {Array.from({ length: segments }, (_, index) => (
        <path
          key={index}
          className="fill-raised stroke-line-strong [stroke-width:1.5] [transition:fill_var(--duration-state)_var(--ease-out)] data-filled:fill-text"
          d={slice(index, segments)}
          data-filled={index < filled || undefined}
        />
      ))}
    </svg>
  );
}

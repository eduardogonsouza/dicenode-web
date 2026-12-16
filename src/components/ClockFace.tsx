interface ClockFaceProps {
  segments: number;
  filled: number;
  size?: number;
}

const RADIUS = 20;

const FACE = "flex-none text-text";

const WEDGE =
  "fill-transparent stroke-current [stroke-width:1.5] data-filled:fill-current data-filled:[fill-opacity:0.75]";

function wedge(index: number, segments: number) {
  const angle = (step: number) => ((step / segments) * 360 - 90) * (Math.PI / 180);
  const [start, end] = [angle(index), angle(index + 1)];
  const point = (radians: number) =>
    `${(Math.cos(radians) * RADIUS).toFixed(2)} ${(Math.sin(radians) * RADIUS).toFixed(2)}`;
  return `M0 0L${point(start)}A${RADIUS} ${RADIUS} 0 0 1 ${point(end)}Z`;
}

export function ClockFace({ segments, filled, size = 48 }: ClockFaceProps) {
  return (
    <svg
      className={FACE}
      width={size}
      height={size}
      viewBox="-22 -22 44 44"
      role="img"
      aria-label={`${filled} de ${segments}`}
    >
      {Array.from({ length: segments }, (_, index) => (
        <path
          key={index}
          className={WEDGE}
          d={wedge(index, segments)}
          data-filled={index < filled || undefined}
        />
      ))}
    </svg>
  );
}

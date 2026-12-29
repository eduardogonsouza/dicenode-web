import { canvasTheme } from "@/utils/tabletop/stage/canvasTheme";
import type { LivePing } from "@/types/live";

const RADIUS = 70;

export function PingMarks({ pings }: { pings: readonly LivePing[] }) {
  return (
    <g aria-hidden="true" pointerEvents="none">
      {pings.map((ping) => (
        <g key={ping.id} transform={`translate(${ping.x} ${ping.y})`}>
          <circle
            className="[transform-box:fill-box] origin-center animate-stage-ping data-echo:animate-stage-echo"
            opacity={0.5}
            r={RADIUS}
            fill="none"
            stroke={canvasTheme.chalk}
            strokeWidth={6}
          />
          <circle
            className="[transform-box:fill-box] origin-center animate-stage-ping data-echo:animate-stage-echo"
            opacity={0}
            data-echo
            r={RADIUS}
            fill="none"
            stroke={canvasTheme.chalk}
            strokeWidth={4}
          />
          <circle r={8} fill={canvasTheme.chalk} stroke={canvasTheme.outline} strokeWidth={3} />
        </g>
      ))}
    </g>
  );
}

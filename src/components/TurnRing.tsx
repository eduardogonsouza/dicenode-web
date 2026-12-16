import { canvasTheme } from "@/utils/tabletop/stage/canvasTheme";
import type { TokenEntity } from "@/types/tabletop";

const STAGE_TURN_RING = "[transform-box:fill-box] origin-center animate-stage-turn";

export function TurnRing({ token }: { token: TokenEntity }) {
  return (
    <circle
      className={STAGE_TURN_RING}
      cx={token.x}
      cy={token.y}
      r={Math.max(token.size, token.height ?? 0) / 2 + 20}
      fill="none"
      stroke={canvasTheme.chalk}
      strokeWidth={4}
      strokeDasharray="12 9"
      aria-hidden="true"
      pointerEvents="none"
    />
  );
}

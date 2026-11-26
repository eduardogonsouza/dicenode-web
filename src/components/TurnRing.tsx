import { canvasTheme } from "@/utils/tabletop/stage/canvasTheme";
import type { TokenEntity } from "@/types/tabletop";
import styles from "@/styles/tabletop.module.scss";

export function TurnRing({ token }: { token: TokenEntity }) {
  return (
    <circle
      className={styles.stageTurnRing}
      cx={token.x}
      cy={token.y}
      r={token.size / 2 + 20}
      fill="none"
      stroke={canvasTheme.chalk}
      strokeWidth={4}
      strokeDasharray="12 9"
      aria-hidden="true"
      pointerEvents="none"
    />
  );
}

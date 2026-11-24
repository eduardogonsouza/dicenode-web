import { useMediaQuery } from "@/hooks/browser";
import { useMotionMode } from "@/utils/shell/motion";

export function useCalmMotion() {
  const deviceCalm = useMediaQuery("(prefers-reduced-motion: reduce)");
  const alwaysCalm = useMotionMode() === "always";
  return deviceCalm || alwaysCalm;
}

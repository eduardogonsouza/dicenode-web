import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { MansionPlan } from "@/features/tabletop/demo/MansionPlan";
import { SceneCanvas } from "@/features/tabletop/stage/SceneCanvas";
import type { TabletopScene } from "@/types/tabletop";
import { HERO_RESTING_STEP, HERO_STEP_MS, heroCycle, heroScene, stageHeroScene } from "./heroLoop";
import styles from "./LandingPage.module.css";

const WIDE_FRAMING = "0 0 1600 1000";
const NARROW_FRAMING = "100 0 1100 1000";
const NARROW_QUERY = "(max-width: 1100px)";

function subscribeToWidth(onChange: () => void) {
  const query = window.matchMedia(NARROW_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function useNarrowScreen() {
  return useSyncExternalStore(
    subscribeToWidth,
    () => window.matchMedia(NARROW_QUERY).matches,
    () => false,
  );
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function useHeroStep() {
  const [reduced] = useState(prefersReducedMotion);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (reduced) {
      return;
    }
    const timer = window.setInterval(() => setStep((current) => current + 1), HERO_STEP_MS);
    return () => window.clearInterval(timer);
  }, [reduced]);

  return reduced ? HERO_RESTING_STEP : step;
}

export function HeroBoard({ scene }: { scene: TabletopScene }) {
  const step = useHeroStep();
  const narrow = useNarrowScreen();
  const staged = useMemo(() => stageHeroScene(scene), [scene]);

  return (
    <div className={styles.heroBoard} aria-hidden="true">
      <SceneCanvas
        key={heroCycle(step)}
        className={styles.heroCanvas}
        scene={heroScene(staged, step)}
        audience="players"
        label="Mesa de exemplo"
        plan={<MansionPlan />}
        framing={narrow ? NARROW_FRAMING : WIDE_FRAMING}
        cover
      />
    </div>
  );
}

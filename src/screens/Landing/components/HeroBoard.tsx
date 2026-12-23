import { useEffect, useMemo, useState } from "react";
import { MansionPlan } from "./MansionPlan";
import { SceneCanvas } from "@/components/SceneCanvas";
import { useMediaQuery } from "@/hooks/browser";
import type { TabletopScene } from "@/types/tabletop";
import {
  HERO_RESTING_STEP,
  HERO_STEP_MS,
  heroCycle,
  heroScene,
  stageHeroScene,
} from "@/utils/landing/heroLoop";

const LANDING_PAGE_HERO_BOARD =
  "absolute inset-0 [z-index:-2] bg-bg [&_[data-token-id]]:[transition:transform_900ms_var(--ease-out)] max-lg:bottom-auto max-lg:h-[60svh]";

const LANDING_PAGE_HERO_CANVAS =
  "block w-full h-full [mask-image:linear-gradient(to_right,#000_72%,transparent_96%)] max-lg:mask-none max-sm:[&_text]:hidden";

const WIDE_FRAMING = "0 0 1600 1000";
const NARROW_FRAMING = "100 0 1100 1000";
const NARROW_QUERY = "(max-width: 1100px)";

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
  const narrow = useMediaQuery(NARROW_QUERY);
  const staged = useMemo(() => stageHeroScene(scene), [scene]);

  return (
    <div className={LANDING_PAGE_HERO_BOARD} aria-hidden="true">
      <SceneCanvas
        key={heroCycle(step)}
        className={LANDING_PAGE_HERO_CANVAS}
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

import { motion } from "motion/react";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { RollReadout } from "@/screens/Archive/components/RollReadout";
import type { AttackRoll } from "@/types/dice";

const ATTACK_DOCK = [
  "fixed inset-x-0 bottom-0 z-2 flex items-start gap-3.5 bg-raised shadow-md pt-3",
  "px-[max(24px,calc((100vw-1392px)/2))] pb-[calc(12px+env(safe-area-inset-bottom))] max-md:px-3",
  "in-data-sections:bottom-(--sheet-bar)",
].join(" ");

const ATTACK_ROWS = "grid flex-1 gap-2.5 min-w-0 wrap-anywhere max-h-[60dvh] overflow-y-auto";

const CRITICAL = [
  "py-1 px-2.5 [font:400_var(--text-control)/1_var(--font-stencil)] border border-text",
  "rounded-(--radius-pill)",
].join(" ");

const ATTACK_DAMAGE = "pt-2.5 border-t border-line";

export function AttackReadout({ attack, children }: { attack: AttackRoll; children: ReactNode }) {
  const dock = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = dock.current;
    const sheet = element?.closest<HTMLElement>("[data-rolling]");
    if (!element || !sheet) return;
    const measure = () => sheet.style.setProperty("--roll-height", element.offsetHeight + "px");
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element, { box: "border-box" });
    return () => {
      observer.disconnect();
      sheet.style.removeProperty("--roll-height");
    };
  }, []);
  return (
    <motion.div
      ref={dock}
      data-attack-dock
      className={ATTACK_DOCK}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 18 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className={ATTACK_ROWS}>
        <RollReadout roll={attack.test}>
          {attack.critical && <span className={CRITICAL}>Crítico</span>}
        </RollReadout>
        {attack.damage && <RollReadout roll={attack.damage} className={ATTACK_DAMAGE} />}
      </div>
      {children}
    </motion.div>
  );
}

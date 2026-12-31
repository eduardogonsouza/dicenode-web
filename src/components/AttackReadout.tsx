import { motion } from "motion/react";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { RollReadout } from "@/screens/Archive/components/RollReadout";
import type { AttackRoll } from "@/types/dice";
import { formatExpression } from "@/utils/dice/dice";

function damageLabel({ damage, critical, plan }: AttackRoll) {
  if (!damage || !plan) return;
  const formula = formatExpression(damage);
  if (!critical) return `Dano · ${formula}`;
  const base = formatExpression({
    count: plan.damage?.count ?? 1,
    sides: damage.sides,
    modifier: 0,
    extra: plan.damage?.extra,
  });
  return `Dano crítico · ${base} → ${formula}`;
}

interface AttackReadoutProps {
  attack: AttackRoll;
  riskName?: string;
  outcome?: ReactNode;
  children: ReactNode;
}

export function AttackReadout({ attack, riskName, outcome, children }: AttackReadoutProps) {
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
      className="fixed left-[var(--menu-width,0px)] right-0 bottom-0 z-2 flex items-start gap-3.5 bg-raised shadow-md pt-3 px-[max(24px,calc((100%-var(--menu-width,0px)-1392px)/2))] pb-[calc(12px+env(safe-area-inset-bottom))] max-md:px-3 in-data-sections:bottom-(--sheet-bar)"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 18 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="flex-1 min-w-0 -my-2 max-h-[60dvh] overflow-y-auto">
        <div className="grid gap-2.5 wrap-anywhere overflow-clip py-2">
          <RollReadout
            roll={attack.test}
            label={attack.plan?.title}
            critical={attack.critical}
            riskName={riskName}
          />
          {outcome}
          {attack.plan && (
            <div
              className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted"
              role="status"
            >
              {attack.critical && (
                <strong className="rounded-full bg-brand px-2.5 py-1 text-on-brand">
                  Crítico ×{attack.plan.multiplier}
                </strong>
              )}
              <span>
                Dado natural:{" "}
                <b className="text-text">{attack.test.total - attack.test.modifier}</b>
              </span>
              <span>
                Margem de crítico: <b className="text-text">{attack.plan.threat}+</b>
              </span>
            </div>
          )}
          {attack.damage && (
            <RollReadout
              roll={attack.damage}
              label={damageLabel(attack)}
              className="pt-2.5 border-t border-line"
            />
          )}
        </div>
      </div>
      {children}
    </motion.div>
  );
}

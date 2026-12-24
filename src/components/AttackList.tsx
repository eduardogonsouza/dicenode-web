import { attackTest, damageRoll } from "@/utils/characters/sheet";
import type { CreatureAttack } from "@/types/archive";
import type { RollRequest } from "@/types/dice";

const PANEL_INK = [
  "flex-none h-7.5 py-0 px-3 [font:600_var(--text-sm)/1_var(--font-sans)] text-on-brand bg-brand border border-solid",
  "[border-color:transparent] rounded-md cursor-pointer [&:not([data-tone=secondary]):hover:not(:disabled)]:bg-brand-dark",
  "[&[data-tone=secondary]:not(:disabled):not(:hover)]:bg-raised",
  "[&[data-tone=secondary]:not(:disabled):not(:hover)]:border-line-strong [&[data-tone=secondary]:not(:disabled)]:text-text",
  "[&[data-tone=secondary]:hover:not(:disabled)]:bg-hover-raised [&[data-tone=secondary]:hover:not(:disabled)]:border-muted",
  "disabled:cursor-not-allowed disabled:[color:var(--disabled-text)] disabled:[background:var(--disabled-bg)]",
  "disabled:[border-color:transparent] focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:2px]",
  "pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-[-8px] pointer-coarse:after:content-['']",
].join(" ");

const DOSSIER_SECTION = "grid gap-1";

const DOSSIER_SECTION_TITLE =
  "m-0 [font:600_var(--text-xs)/24px_var(--font-sans)] [border-bottom:1px_solid_var(--line)]";

const DOSSIER_ATTACK =
  "grid [grid-template-columns:minmax(0,1fr)_auto_auto] items-center gap-1 pb-1 [border-bottom:1px_solid_var(--line)]";

const DOSSIER_ATTACK_NAME =
  "grid min-w-0 [font:800_var(--text-sm)/1.3_var(--font-sans)] [&_small]:overflow-hidden [&_small]:[font:400_var(--text-xs)/1.3_var(--font-sans)] [&_small]:text-ellipsis [&_small]:whitespace-nowrap";

interface AttackListProps {
  attacks: CreatureAttack[];
  onRoll: (request: RollRequest, damageText?: string) => void;
}

export function AttackList({ attacks, onRoll }: AttackListProps) {
  return (
    attacks.length > 0 && (
      <section className={DOSSIER_SECTION} aria-label="Ataques">
        <h3 className={DOSSIER_SECTION_TITLE}>Ataques</h3>
        {attacks.map((attack) => {
          const damage = damageRoll(attack);
          return (
            <div key={attack.id} className={DOSSIER_ATTACK}>
              <span className={DOSSIER_ATTACK_NAME}>
                {attack.name}
                <small>
                  {attack.bonus >= 0 ? `+${attack.bonus}` : attack.bonus}
                  {attack.damage && ` · ${attack.damage}`}
                </small>
              </span>
              <button
                type="button"
                className={PANEL_INK}
                onClick={() => onRoll(attackTest(attack))}
              >
                Teste
              </button>
              <button
                type="button"
                className={PANEL_INK}
                data-tone="secondary"
                disabled={!damage}
                onClick={() => damage && onRoll(damage, attack.damage)}
              >
                Dano
              </button>
            </div>
          );
        })}
      </section>
    )
  );
}

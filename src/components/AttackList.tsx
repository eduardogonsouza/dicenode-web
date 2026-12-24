import { attackTest, damageRoll, sheetAttackTest } from "@/utils/characters/sheet";
import type { CharacterData, SheetAttack } from "@/types/character";
import type { RollRequest } from "@/types/dice";
import type { ComponentProps } from "react";

interface AttackListProps {
  attacks: SheetAttack[];
  data?: CharacterData;
  onRoll: (request: RollRequest, damageText?: string) => void;
}

export function AttackList({ attacks, data, onRoll }: AttackListProps) {
  return (
    attacks.length > 0 && (
      <section className="grid gap-1" aria-label="Ataques">
        <h3 className="m-0 [font:600_var(--text-xs)/24px_var(--font-sans)] [border-bottom:1px_solid_var(--line)]">
          Ataques
        </h3>
        {attacks.map((attack) => {
          const damage = damageRoll(attack, data?.attributes);
          const test = data ? sheetAttackTest(data, attack) : attackTest(attack);
          return (
            <div
              key={attack.id}
              className="grid [grid-template-columns:minmax(0,1fr)_auto_auto] items-center gap-1 pb-1 [border-bottom:1px_solid_var(--line)]"
            >
              <span className="grid min-w-0 [font:800_var(--text-sm)/1.3_var(--font-sans)] [&_small]:overflow-hidden [&_small]:[font:400_var(--text-xs)/1.3_var(--font-sans)] [&_small]:text-ellipsis [&_small]:whitespace-nowrap">
                {attack.name}
                <small>
                  {attack.bonus >= 0 ? `+${attack.bonus}` : attack.bonus}
                  {attack.damage && ` · ${attack.damage}`}
                </small>
              </span>
              <AttackButton type="button" onClick={() => onRoll(test)}>
                Teste
              </AttackButton>
              <AttackButton
                type="button"
                data-tone="secondary"
                disabled={!damage}
                onClick={() => damage && onRoll(damage, attack.damage)}
              >
                Dano
              </AttackButton>
            </div>
          );
        })}
      </section>
    )
  );
}

function AttackButton({ children, ...props }: ComponentProps<"button">) {
  return (
    <button
      className="flex-none h-7.5 py-0 px-3 [font:600_var(--text-sm)/1_var(--font-sans)] text-on-brand bg-brand border border-solid [border-color:transparent] rounded-md cursor-pointer [&:not([data-tone=secondary]):hover:not(:disabled)]:bg-brand-dark [&[data-tone=secondary]:not(:disabled):not(:hover)]:bg-raised [&[data-tone=secondary]:not(:disabled):not(:hover)]:border-line-strong [&[data-tone=secondary]:not(:disabled)]:text-text [&[data-tone=secondary]:hover:not(:disabled)]:bg-hover-raised [&[data-tone=secondary]:hover:not(:disabled)]:border-muted disabled:cursor-not-allowed disabled:[color:var(--disabled-text)] disabled:[background:var(--disabled-bg)] disabled:[border-color:transparent] focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:2px] pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-[-8px] pointer-coarse:after:content-['']"
      {...props}
    >
      {children}
    </button>
  );
}

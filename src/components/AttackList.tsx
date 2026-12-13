import { attackTest, damageRoll } from "@/utils/characters/sheet";
import type { CreatureAttack } from "@/types/archive";
import type { RollRequest } from "@/types/dice";
import panel from "@/styles/tabletop.module.scss";
import styles from "@/styles/archive.module.scss";

interface AttackListProps {
  attacks: CreatureAttack[];
  onRoll: (request: RollRequest) => void;
}

export function AttackList({ attacks, onRoll }: AttackListProps) {
  return (
    attacks.length > 0 && (
      <section className={styles.dossierSection} aria-label="Ataques">
        <h3 className={styles.dossierSectionTitle}>Ataques</h3>
        {attacks.map((attack) => {
          const damage = damageRoll(attack);
          return (
            <div key={attack.id} className={styles.dossierAttack}>
              <span className={styles.dossierAttackName}>
                {attack.name}
                <small>
                  {attack.bonus >= 0 ? `+${attack.bonus}` : attack.bonus}
                  {attack.damage && ` · ${attack.damage}`}
                </small>
              </span>
              <button
                type="button"
                className={`${panel.panelInk} pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-[-8px] pointer-coarse:after:content-['']`}
                onClick={() => onRoll(attackTest(attack))}
              >
                Teste
              </button>
              <button
                type="button"
                className={`${panel.panelInk} pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-[-8px] pointer-coarse:after:content-['']`}
                data-tone="secondary"
                disabled={!damage}
                onClick={() => damage && onRoll(damage)}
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

import { IconDice5 } from "@tabler/icons-react";
import { Link } from "react-router";
import { PaperCard } from "@/components/PaperCard";
import { readResourceMode } from "@/utils/archive/creatureData";
import { attackTest, damageRoll } from "@/utils/characters/sheet";
import { attributes, elements, skills } from "@/utils/ordem/skills";
import type { DossierContext } from "@/types/editor";
import { creatureAttacks, creatureSkillTest, skillIsActive } from "@/utils/archive/creatureRolls";
import { RichValue } from "@/components/richDoc/RichValue";
import { linkedTokenId, ORPHAN_PREFIX, readNumber, readText } from "@/utils/archive/entries";
import { useCreatures } from "@/hooks/archive/queries";
import panel from "@/styles/tabletop.module.scss";
import styles from "@/styles/archive.module.scss";
import { textButtonClass } from "@/components/TextButton";
import sheet from "@/styles/components.module.scss";

const PROSE = [
  { key: "resistencias", label: "Resistências" },
  { key: "acoes", label: "Ações" },
  { key: "habilidades", label: "Habilidades" },
] as const;

function Figure({ label, value }: { label: string; value: number | null }) {
  return (
    <div className={styles.dossierFigure}>
      <dt>{label}</dt>
      <dd>{value ?? "—"}</dd>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <PaperCard label="Dossiê">
      <p className={sheet.sheetMuted}>{text}</p>
    </PaperCard>
  );
}

export function CreatureDossier({ creatureId, tokenName, onRoll }: DossierContext) {
  const creatures = useCreatures();
  if (!tokenName) {
    return <Empty text="Selecione um token com ficha para ler o dossiê dele aqui." />;
  }
  if (!creatureId) {
    return <Empty text={`${tokenName} não tem ficha. Ligue um token a uma ficha no Bestiário.`} />;
  }
  if (creatures.isPending) {
    return <Empty text="Abrindo o dossiê…" />;
  }
  const creature = creatures.data?.find((entry) => entry.id === creatureId);
  if (!creature) {
    return <Empty text="A ficha deste token não está mais no Bestiário." />;
  }

  const { data } = creature;
  const element = elements.find((entry) => entry.value === readText(data, "elemento"));
  const resources =
    readResourceMode(data) === "pd"
      ? [{ label: "PD", key: "pd" }]
      : [
          { label: "PE", key: "pe" },
          { label: "SAN", key: "san" },
        ];
  const attacks = creatureAttacks(data);
  const trained = skills.filter((skill) => skillIsActive(data, skill));
  const vd = readNumber(data, "vd");
  const movement = readNumber(data, "deslocamento");
  const archiveKey = linkedTokenId(creature) ?? `${ORPHAN_PREFIX}${creature.id}`;

  return (
    <PaperCard label="Dossiê" title={creature.name} meta={vd !== null ? `VD ${vd}` : undefined}>
      <div className={styles.dossierBody}>
        <p className={styles.dossierMeta}>
          {element && (
            <span className={styles.dossierElement}>
              <span className={styles.dossierDot} style={{ background: element.color }} />
              {element.label}
            </span>
          )}
          {movement !== null && <span>{movement} m</span>}
        </p>

        <dl className={styles.dossierFigures}>
          <Figure label="PV" value={readNumber(data, "pv")} />
          <Figure label="Defesa" value={readNumber(data, "defesa")} />
          {resources.map((resource) => (
            <Figure
              key={resource.key}
              label={resource.label}
              value={readNumber(data, resource.key)}
            />
          ))}
        </dl>

        <dl className={styles.dossierAttributes}>
          {attributes.map((attribute) => (
            <Figure
              key={attribute.key}
              label={attribute.short}
              value={readNumber(data, attribute.key)}
            />
          ))}
        </dl>

        {attacks.length > 0 && (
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
                    className={panel.panelInk}
                    onClick={() => onRoll(attackTest(attack))}
                  >
                    Teste
                  </button>
                  <button
                    type="button"
                    className={panel.panelInk}
                    disabled={!damage}
                    onClick={() => damage && onRoll(damage)}
                  >
                    Dano
                  </button>
                </div>
              );
            })}
          </section>
        )}

        {trained.length > 0 && (
          <section className={styles.dossierSection} aria-label="Perícias">
            <h3 className={styles.dossierSectionTitle}>Perícias</h3>
            <ul className={styles.dossierSkills}>
              {trained.map((skill) => {
                const test = creatureSkillTest(data, skill);
                return (
                  <li key={skill.key}>
                    <button type="button" onClick={() => onRoll(test)}>
                      <IconDice5 aria-hidden="true" />
                      {skill.label}
                      <span>
                        {test.modifier && test.modifier > 0 ? `+${test.modifier}` : test.modifier}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {PROSE.map(({ key, label }) => {
          const text = readText(data, key).trim();
          return text ? (
            <section key={key} className={styles.dossierSection}>
              <h3 className={styles.dossierSectionTitle}>{label}</h3>
              <div className={styles.dossierProse}>
                <RichValue value={text} />
              </div>
            </section>
          ) : null;
        })}

        <Link to={`/arquivo/${archiveKey}`} target="_blank" className={textButtonClass()}>
          Editar no Bestiário
        </Link>
      </div>
    </PaperCard>
  );
}

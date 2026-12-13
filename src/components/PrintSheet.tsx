import type { ReactNode } from "react";
import type { CharacterData, CharacterVitals } from "@/types/character";
import type { OrdemCatalog } from "@/types/ordem";
import type { RollRequest } from "@/types/dice";
import { formatExpression, formatModifier } from "@/utils/dice/dice";
import { block, defense, dodge, resistances } from "@/utils/characters/defenses";
import {
  carryLimit,
  criticalText,
  damageRoll,
  inventoryLoad,
  ITEM_CATEGORIES,
  itemsByCategory,
  patente,
  sheetAttackTest,
  shownVitals,
  skillAttribute,
  skillBonus,
  VITALS,
} from "@/utils/characters/sheet";
import { attributes, skills } from "@/utils/ordem/skills";
import { plainText } from "@/utils/richDoc";
import { AttributeStar } from "@/screens/Wizard/components/AttributeStar";
import { diceText } from "./SheetCards";
import styles from "@/styles/characters.module.scss";

const ATTACK_LINES = 9;
const ITEM_LINES = 14;
const ABILITY_LINES = 10;

interface PrintSheetProps {
  name: string;
  campaign: string;
  data: CharacterData;
  catalog: OrdemCatalog;
  max: CharacterVitals | null;
}

function Field({ label, children }: { label: string; children?: ReactNode }) {
  return (
    <div className={styles.charactersPrintField}>
      <span className={styles.charactersPrintLabel}>{label}</span>
      <span className={styles.charactersPrintValue}>{children}</span>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.charactersPrintSection}>
      <h2 className={styles.charactersPrintTitle}>{title}</h2>
      {children}
    </section>
  );
}

function rollText({ count = 1, sides = 20, modifier = 0 }: RollRequest) {
  return formatExpression({ count, sides, modifier });
}

function blankRows(count: number, columns: number, key: string) {
  return Array.from({ length: Math.max(0, count) }, (_, row) => (
    <tr key={`${key}-${row}`}>
      {Array.from({ length: columns }, (_, column) => (
        <td key={column} />
      ))}
    </tr>
  ));
}

function FrontPage({ name, campaign, data, catalog, max }: PrintSheetProps) {
  const rank = patente(data, catalog);
  const worn = data.inventory.items.filter((item) => item.equipped && item.kind === "protecao");
  const resisted = resistances(data);
  return (
    <div className={styles.charactersPrintPage}>
      <header className={styles.charactersPrintHead}>
        <Field label="Personagem">{name}</Field>
        <Field label="Jogador">{data.identity.player}</Field>
        <Field label="Campanha">{campaign}</Field>
      </header>
      <div className={styles.charactersPrintColumns}>
        <div className={styles.charactersPrintStack}>
          <Section title="Atributos">
            <div className={styles.charactersPrintAttributes}>
              <AttributeStar values={data.attributes} controls={(_key, _label, value) => value} />
            </div>
          </Section>
          <div className={styles.charactersPrintGrid}>
            <Field label="Origem">{data.origin?.label}</Field>
            <Field label="Classe">{data.klass?.label}</Field>
            <Field label="Trilha">{data.trail?.label}</Field>
            <Field label="NEX">{data.progression.nex}%</Field>
            <Field label="Patente">{rank?.name}</Field>
            <Field label="Desloc." />
          </div>
          <Section title="Vitais">
            <div className={styles.charactersPrintVitals}>
              {shownVitals(data).map((key) => {
                const vital = VITALS.find((entry) => entry.key === key);
                return (
                  <div key={key} className={styles.charactersPrintVital}>
                    <span className={styles.charactersPrintLabel}>
                      {vital?.label} · {vital?.name}
                    </span>
                    <span className={styles.charactersPrintVitalValue}>
                      <span>{data.vitals[key]}</span> / <b>{max?.[key] ?? "—"}</b>
                    </span>
                  </div>
                );
              })}
            </div>
          </Section>
          <Section title="Defesa">
            <div className={styles.charactersPrintGrid}>
              <Field label="Defesa">{defense(data)}</Field>
              <Field label="Esquiva">{dodge(data)}</Field>
              <Field label="Bloqueio">RD {block(data)}</Field>
            </div>
            <Field label="Proteção">{worn.map((item) => item.name).join(", ")}</Field>
            <Field label="Resistências">
              {resisted.map((entry) => `${entry.type} ${entry.value}`).join(", ")}
            </Field>
          </Section>
        </div>
        <Section title="Perícias">
          <table className={styles.charactersPrintTable}>
            <thead>
              <tr>
                <th scope="col">Perícia</th>
                <th scope="col">Dados</th>
                <th scope="col">Treino</th>
                <th scope="col">Outros</th>
                <th scope="col">Total</th>
              </tr>
            </thead>
            <tbody>
              {skills.map((skill) => {
                const entry = data.skills[skill.key] ?? { trained: 0, other: 0 };
                const attribute = skillAttribute(data, skill);
                const short = attributes.find((option) => option.key === attribute)?.short;
                return (
                  <tr key={skill.key} data-trained={entry.trained > 0 || undefined}>
                    <th scope="row">
                      {skill.label}
                      {skill.trainedOnly && "*"}
                      {skill.loadPenalty && "+"}
                    </th>
                    <td>
                      {diceText(data, attribute)} {short}
                    </td>
                    <td>{entry.trained || ""}</td>
                    <td>{entry.other || ""}</td>
                    <td>{formatModifier(skillBonus(data, skill))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className={styles.charactersPrintNote}>* só com treino · + penalidade de carga</p>
        </Section>
      </div>
      <Section title="Ataques">
        <table className={styles.charactersPrintTable}>
          <thead>
            <tr>
              <th scope="col">Ataque</th>
              <th scope="col">Teste</th>
              <th scope="col">Dano</th>
              <th scope="col">Crítico</th>
              <th scope="col">Alcance</th>
              <th scope="col">Especial</th>
            </tr>
          </thead>
          <tbody>
            {data.attacks.map((attack) => {
              const damage = damageRoll(attack, data.attributes);
              return (
                <tr key={attack.id}>
                  <th scope="row">{attack.name}</th>
                  <td>{rollText(sheetAttackTest(data, attack))}</td>
                  <td>
                    {damage ? rollText(damage) : attack.damage}
                    {attack.extraDamage && ` + ${attack.extraDamage}`} {attack.damageType}
                  </td>
                  <td>{criticalText(attack)}</td>
                  <td>{attack.range}</td>
                  <td>{plainText(attack.notes)}</td>
                </tr>
              );
            })}
            {blankRows(ATTACK_LINES - data.attacks.length, 6, "ataque")}
          </tbody>
        </table>
      </Section>
    </div>
  );
}

function BackPage({ data, catalog }: PrintSheetProps) {
  const rank = patente(data, catalog);
  const carried = itemsByCategory(data);
  const abilities = [
    ...data.powers.map((power) => ({
      key: power.id,
      name: power.label,
      kind: "Poder",
      text: plainText(power.description ?? ""),
    })),
    ...data.rituals.map((ritual) => ({
      key: ritual.id,
      name: ritual.label,
      kind: ritual.circle ? `Ritual ${ritual.circle}º círculo` : "Ritual",
      text: [ritual.execution, ritual.range, ritual.target ?? ritual.area, ritual.duration]
        .filter(Boolean)
        .join(" · "),
    })),
  ];
  return (
    <div className={styles.charactersPrintPage} data-back>
      <Section title="Habilidades e rituais">
        <table className={styles.charactersPrintTable} data-wrap>
          <thead>
            <tr>
              <th scope="col">Nome</th>
              <th scope="col">Tipo</th>
              <th scope="col">Descrição</th>
            </tr>
          </thead>
          <tbody>
            {abilities.map((ability) => (
              <tr key={ability.key}>
                <th scope="row">{ability.name}</th>
                <td>{ability.kind}</td>
                <td>{ability.text}</td>
              </tr>
            ))}
            {blankRows(ABILITY_LINES - abilities.length, 3, "habilidade")}
          </tbody>
        </table>
      </Section>
      <Section title="Inventário">
        <div className={styles.charactersPrintGrid}>
          <Field label="Prestígio">{data.inventory.prestige}</Field>
          <Field label="Patente">{rank?.name}</Field>
          <Field label="Limite de crédito">{rank?.creditLimit}</Field>
          <Field label="Carga">
            {inventoryLoad(data)} / {carryLimit(data)}
          </Field>
          {ITEM_CATEGORIES.map((category) => (
            <Field key={category} label={`Itens ${category}`}>
              {carried[category]} / {rank?.itemLimits[category] ?? "—"}
            </Field>
          ))}
        </div>
        <table className={styles.charactersPrintTable}>
          <thead>
            <tr>
              <th scope="col">Item</th>
              <th scope="col">Categoria</th>
              <th scope="col">Espaços</th>
              <th scope="col">Qtd.</th>
            </tr>
          </thead>
          <tbody>
            {data.inventory.items.map((item) => (
              <tr key={item.uid}>
                <th scope="row">{item.name}</th>
                <td>{item.category}</td>
                <td>{item.slots}</td>
                <td>{item.quantity}</td>
              </tr>
            ))}
            {blankRows(ITEM_LINES - data.inventory.items.length, 4, "item")}
          </tbody>
        </table>
      </Section>
      <Section title="Descrição">
        <div className={styles.charactersPrintStory}>
          <Field label="Aparência">{plainText(data.identity.appearance)}</Field>
          <Field label="Personalidade">{plainText(data.identity.personality)}</Field>
          <Field label="Histórico">{plainText(data.identity.background)}</Field>
          <Field label="Objetivo">{plainText(data.identity.objective)}</Field>
        </div>
      </Section>
    </div>
  );
}

export function PrintSheet(props: PrintSheetProps) {
  return (
    <div className={styles.charactersPrint}>
      <FrontPage {...props} />
      <BackPage {...props} />
    </div>
  );
}

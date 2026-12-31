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
import { effortUnit, turnLimit } from "@/utils/characters/spending";
import { attributes, skills } from "@/utils/ordem/skills";
import { plainText } from "@/utils/richDoc";
import { AttributeStar } from "@/screens/Wizard/components/AttributeStar";
import { PrintField, PrintPaper, PrintSection, PrintTable } from "./PrintParts";
import { diceText } from "./SheetCards";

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

function rollText(request: RollRequest) {
  return formatExpression({ count: 1, modifier: 0, ...request });
}

function blankRows(count: number, columns: number, key: string) {
  return Array.from({ length: Math.max(0, count) }, (_, row) => (
    <tr data-blank key={`${key}-${row}`}>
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
    <div className="grid grid-cols-1 gap-[4mm] data-back:break-before-page">
      <header className="grid grid-cols-[2fr_1.4fr_1.4fr] gap-[4mm] pb-[2mm] border-b-[0.6mm] border-line [--field-size:var(--text-print-heading)]">
        <PrintField label="Personagem">{name}</PrintField>
        <PrintField label="Jogador">{data.identity.player}</PrintField>
        <PrintField label="Campanha">{campaign}</PrintField>
      </header>
      <div className="grid grid-cols-[72mm_minmax(0,1fr)] gap-[5mm] items-start max-[640px]:grid-cols-1">
        <div className="grid grid-cols-1 gap-[4mm]">
          <PrintSection title="Atributos">
            <AttributeStar values={data.attributes} controls={(_key, _label, value) => value} />
          </PrintSection>
          <div className="grid grid-cols-3 gap-y-[2.5mm] gap-x-[3mm] [section>&]:grid-cols-4">
            <PrintField label="Origem">{data.origin?.label}</PrintField>
            <PrintField label="Classe">{data.klass?.label}</PrintField>
            <PrintField label="Trilha">{data.trail?.label}</PrintField>
            <PrintField label="NEX">{data.progression.nex}%</PrintField>
            <PrintField label="Patente">{rank?.name}</PrintField>
            <PrintField label="Desloc." />
          </div>
          <PrintSection title="Vitais">
            <div className="grid gap-[2mm]">
              {shownVitals(data).map((key) => {
                const vital = VITALS.find((entry) => entry.key === key);
                return (
                  <div
                    key={key}
                    className="flex items-baseline justify-between gap-[2mm] py-[2mm] px-[2.5mm] border-[0.4mm] border-line"
                  >
                    <span className="[font:600_var(--text-xs)/1.2_var(--font-sans)]">
                      {vital?.label} · {vital?.name}
                    </span>
                    <span className="[font:400_var(--text-print-vital)/1_var(--font-stencil)] whitespace-nowrap">
                      <span>{data.vitals[key]}</span> / <b>{max?.[key] ?? "—"}</b>
                    </span>
                  </div>
                );
              })}
            </div>
          </PrintSection>
          <PrintSection title="Defesa">
            <div className="grid grid-cols-3 gap-y-[2.5mm] gap-x-[3mm] [section>&]:grid-cols-4">
              <PrintField label="Defesa">{defense(data)}</PrintField>
              <PrintField label="Esquiva">{dodge(data)}</PrintField>
              <PrintField label="Bloqueio">RD {block(data)}</PrintField>
              <PrintField label={`${effortUnit(data)}/turno`}>
                {turnLimit(data, catalog).total}
              </PrintField>
            </div>
            <PrintField label="Proteção">{worn.map((item) => item.name).join(", ")}</PrintField>
            <PrintField label="Resistências">
              {resisted.map((entry) => `${entry.type} ${entry.value}`).join(", ")}
            </PrintField>
          </PrintSection>
        </div>
        <PrintSection title="Perícias">
          <PrintTable>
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
          </PrintTable>
          <p className="m-0 [font:400_var(--text-print-note)/1.2_var(--font-sans)]">
            * só com treino · + penalidade de carga
          </p>
        </PrintSection>
      </div>
      <PrintSection title="Ataques">
        <PrintTable>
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
        </PrintTable>
      </PrintSection>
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
    <div className="grid grid-cols-1 gap-[4mm] data-back:break-before-page" data-back>
      <PrintSection title="Habilidades e rituais">
        <PrintTable data-wrap>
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
        </PrintTable>
      </PrintSection>
      <PrintSection title="Inventário">
        <div className="grid grid-cols-3 gap-y-[2.5mm] gap-x-[3mm] [section>&]:grid-cols-4">
          <PrintField label="Prestígio">{data.inventory.prestige}</PrintField>
          <PrintField label="Patente">{rank?.name}</PrintField>
          <PrintField label="Limite de crédito">{rank?.creditLimit}</PrintField>
          <PrintField label="Carga">
            {inventoryLoad(data)} / {carryLimit(data)}
          </PrintField>
          {ITEM_CATEGORIES.map((category) => (
            <PrintField key={category} label={`Itens ${category}`}>
              {carried[category]} / {rank?.itemLimits[category] ?? "—"}
            </PrintField>
          ))}
        </div>
        <PrintTable>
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
        </PrintTable>
      </PrintSection>
      <PrintSection title="Descrição">
        <div data-story className="grid grid-cols-2 gap-y-[3mm] gap-x-[5mm]">
          <PrintField label="Aparência">{plainText(data.identity.appearance)}</PrintField>
          <PrintField label="Personalidade">{plainText(data.identity.personality)}</PrintField>
          <PrintField label="Histórico">{plainText(data.identity.background)}</PrintField>
          <PrintField label="Objetivo">{plainText(data.identity.objective)}</PrintField>
          {data.identity.notes && (
            <PrintField label="Anotações">{plainText(data.identity.notes)}</PrintField>
          )}
        </div>
      </PrintSection>
    </div>
  );
}

export function PrintSheet(props: PrintSheetProps) {
  return (
    <PrintPaper>
      <FrontPage {...props} />
      <BackPage {...props} />
    </PrintPaper>
  );
}

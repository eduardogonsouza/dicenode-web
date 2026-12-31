import type { ReactNode, ComponentProps } from "react";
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

function Field({ label, children }: { label: string; children?: ReactNode }) {
  return (
    <div className="grid gap-[0.6mm] min-w-0">
      <span className="[font:600_var(--text-xs)/1.2_var(--font-sans)]">{label}</span>
      <span className="min-h-[5mm] pb-[0.6mm] [font:700_var(--field-size,var(--text-print-value))/1.3_var(--font-sans)] border-b-[0.3mm] border-line wrap-anywhere whitespace-pre-line in-data-story:min-h-[32mm] in-data-story:py-[1.5mm] in-data-story:px-[2mm] in-data-story:font-normal in-data-story:border-[0.3mm]">
        {children}
      </span>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid grid-cols-1 gap-[2mm] break-inside-avoid">
      <h2 className="[font:600_var(--text-xs)/1.2_var(--font-sans)] m-0 py-[1mm] px-[2mm] text-bg bg-text">
        {title}
      </h2>
      {children}
    </section>
  );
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
        <Field label="Personagem">{name}</Field>
        <Field label="Jogador">{data.identity.player}</Field>
        <Field label="Campanha">{campaign}</Field>
      </header>
      <div className="grid grid-cols-[72mm_minmax(0,1fr)] gap-[5mm] items-start max-[640px]:grid-cols-1">
        <div className="grid grid-cols-1 gap-[4mm]">
          <Section title="Atributos">
            <AttributeStar values={data.attributes} controls={(_key, _label, value) => value} />
          </Section>
          <div className="grid grid-cols-3 gap-y-[2.5mm] gap-x-[3mm] [section>&]:grid-cols-4">
            <Field label="Origem">{data.origin?.label}</Field>
            <Field label="Classe">{data.klass?.label}</Field>
            <Field label="Trilha">{data.trail?.label}</Field>
            <Field label="NEX">{data.progression.nex}%</Field>
            <Field label="Patente">{rank?.name}</Field>
            <Field label="Desloc." />
          </div>
          <Section title="Vitais">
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
          </Section>
          <Section title="Defesa">
            <div className="grid grid-cols-3 gap-y-[2.5mm] gap-x-[3mm] [section>&]:grid-cols-4">
              <Field label="Defesa">{defense(data)}</Field>
              <Field label="Esquiva">{dodge(data)}</Field>
              <Field label="Bloqueio">RD {block(data)}</Field>
              <Field label={`${effortUnit(data)}/turno`}>{turnLimit(data, catalog).total}</Field>
            </div>
            <Field label="Proteção">{worn.map((item) => item.name).join(", ")}</Field>
            <Field label="Resistências">
              {resisted.map((entry) => `${entry.type} ${entry.value}`).join(", ")}
            </Field>
          </Section>
        </div>
        <Section title="Perícias">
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
        </Section>
      </div>
      <Section title="Ataques">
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
    <div className="grid grid-cols-1 gap-[4mm] data-back:break-before-page" data-back>
      <Section title="Habilidades e rituais">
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
      </Section>
      <Section title="Inventário">
        <div className="grid grid-cols-3 gap-y-[2.5mm] gap-x-[3mm] [section>&]:grid-cols-4">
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
      </Section>
      <Section title="Descrição">
        <div data-story className="grid grid-cols-2 gap-y-[3mm] gap-x-[5mm]">
          <Field label="Aparência">{plainText(data.identity.appearance)}</Field>
          <Field label="Personalidade">{plainText(data.identity.personality)}</Field>
          <Field label="Histórico">{plainText(data.identity.background)}</Field>
          <Field label="Objetivo">{plainText(data.identity.objective)}</Field>
          {data.identity.notes && <Field label="Anotações">{plainText(data.identity.notes)}</Field>}
        </div>
      </Section>
    </div>
  );
}

export function PrintSheet(props: PrintSheetProps) {
  return (
    <div
      data-print-sheet
      className="hidden print:block bg-[var(--print-paper)] text-[color:var(--print-ink)] [print-color-adjust:exact] [font:400_var(--text-print-body)/1.3_var(--font-sans)] [--text:var(--print-ink)] [--muted:var(--print-ink)] [--line:var(--print-ink)] [--line-strong:var(--print-ink)] [--brand:var(--print-ink)] [--bg:var(--print-paper)] [--surface:var(--print-paper)] [--raised:var(--print-paper)] [--hover:var(--print-paper)] [--on-brand:var(--print-paper)]"
    >
      <FrontPage {...props} />
      <BackPage {...props} />
    </div>
  );
}

function PrintTable({ children, ...props }: ComponentProps<"table">) {
  return (
    <table
      className="w-full border-collapse [&_tbody]:wrap-anywhere [font:400_var(--text-print-table)/1.25_var(--font-sans)] [&_:is(th,td)]:py-[0.8mm] [&_:is(th,td)]:px-[1.2mm] [&_:is(th,td)]:text-left [&_:is(th,td)]:align-top [&_thead_th]:h-auto [&_thead_th]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&_thead_th]:border-b-[0.4mm] [&_thead_th]:border-line [&_tbody_tr:not([data-blank])_:is(th,td)]:h-[5.2mm] [&_tr[data-blank]_td]:h-[4.5mm] [&_tbody_:is(th,td)]:border-b-[0.2mm] [&_tbody_:is(th,td)]:border-[color-mix(in_srgb,var(--print-ink)_45%,transparent)] [&_tbody_tr]:break-inside-avoid [&_tbody_tr:not([data-trained])_th]:font-normal [&_tr[data-trained]_th]:font-bold data-wrap:[&_td:last-child]:w-[62%] data-wrap:[&_td:last-child]:[font-family:var(--font-sans)]"
      {...props}
    >
      {children}
    </table>
  );
}

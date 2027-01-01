import { BlockPrint } from "@/components/BlockPrint";
import { PrintField, PrintSection } from "@/components/PrintParts";
import { PrintRows } from "@/components/PrintRows";
import type { FantasySheet } from "@/types/fantasy";
import { formatModifier } from "@/utils/dice/dice";
import { DEFENSE_LISTS } from "@/utils/systems/fantasy/defenses";
import {
  ABILITIES,
  circleName,
  COINS,
  FANTASY_SKILLS,
  TRAININGS,
} from "@/utils/systems/fantasy/labels";
import {
  initiative,
  modifier,
  proficiency,
  saveBonus,
  skillBonus,
  spellNumbers,
} from "@/utils/systems/fantasy/rules";
import { ABILITY_KEYS, SKILL_KEYS } from "@/utils/systems/fantasy/schema";

interface FantasyPrintProps {
  name: string;
  player: string;
  campaign: string;
  data: FantasySheet;
}

const signed = (value: number) => formatModifier(value);

export function FantasyPrint({ data, ...head }: FantasyPrintProps) {
  const magic = spellNumbers(data);
  const facts = [
    ["Classe e nível", `${data.klass || "—"} ${data.level}`],
    ["Espécie", data.species],
    ["Antecedente", data.background],
    ["Classe de Armadura", String(data.armorClass)],
    ["Iniciativa", signed(initiative(data))],
    ["Deslocamento", data.speed],
    ["Proficiência", signed(proficiency(data.level))],
    ["Dados de vida", `${data.level}d${data.hitDice.size}`],
    ...(magic
      ? [["Magia", `Dificuldade ${magic.difficulty}, ataque ${signed(magic.attack)}`]]
      : []),
  ];
  return (
    <BlockPrint {...head} data={data}>
      <PrintSection title="Personagem">
        <div className="grid grid-cols-3 gap-[2mm]">
          {facts.map(([label = "", value]) => (
            <PrintField key={label} label={label}>
              {value}
            </PrintField>
          ))}
        </div>
      </PrintSection>
      <PrintRows
        title="Atributos"
        heads={["Atributo", "Valor", "Modificador", "Resistência"]}
        rows={ABILITY_KEYS.map((key) => [
          ABILITIES[key],
          String(data.abilities[key]),
          signed(modifier(data.abilities[key])),
          signed(saveBonus(data, key)),
        ])}
      />
      <PrintRows
        title="Perícias"
        heads={["Perícia", "Bônus", "Treino"]}
        rows={SKILL_KEYS.map((key) => [
          FANTASY_SKILLS[key].label,
          signed(skillBonus(data, key)),
          TRAININGS[data.skills[key]].label,
        ])}
      />
      <PrintRows
        title="Ataques"
        heads={["Ataque", "Acerto", "Dano"]}
        rows={data.attacks.map(({ name, bonus, damage, damageType }) => [
          name,
          signed(bonus),
          `${damage} ${damageType}`.trim(),
        ])}
      />
      <PrintRows
        title="Defesas"
        heads={["Contra dano", "Tipos"]}
        rows={DEFENSE_LISTS.flatMap(({ key, label }) =>
          data.defenses[key].length > 0 ? [[label, data.defenses[key].join(", ")]] : [],
        )}
      />
      <PrintRows
        title="Espaços de magia"
        heads={["Círculo", "Espaços"]}
        rows={data.slots.flatMap(({ max }, index) =>
          max > 0 ? [[circleName(index + 1), String(max)]] : [],
        )}
      />
      <PrintRows
        title="Magias"
        heads={["Magia", "Círculo", "Preparada"]}
        rows={data.spells.map(({ name, level, prepared }) => [
          name,
          circleName(level),
          prepared || level === 0 ? "sim" : "não",
        ])}
      />
      <PrintRows
        title="Características"
        heads={["Característica", "Texto"]}
        rows={data.features.map(({ name, text }) => [name, text])}
      />
      <PrintRows
        title="Itens"
        heads={["Item", "Quantidade"]}
        rows={data.items.map(({ name, quantity }) => [name, String(quantity)])}
      />
      <PrintSection title="Moedas">
        <PrintField label={Object.values(COINS).join(", ")}>
          {Object.values(data.coins).join(", ")}
        </PrintField>
      </PrintSection>
    </BlockPrint>
  );
}

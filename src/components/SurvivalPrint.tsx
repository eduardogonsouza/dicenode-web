import { BlockPrint } from "@/components/BlockPrint";
import { PrintRows } from "@/components/PrintRows";
import type { SurvivalSheet } from "@/types/survival";
import { labelOf } from "@/utils/systems/survival/rules";
import { ATTRIBUTE_KEYS } from "@/utils/systems/survival/schema";
import { ATTRIBUTE_SKILLS } from "@/utils/systems/survival/texts";

interface SurvivalPrintProps {
  name: string;
  player: string;
  campaign: string;
  data: SurvivalSheet;
}

export function SurvivalPrint({ data, ...head }: SurvivalPrintProps) {
  return (
    <BlockPrint {...head} data={data}>
      <PrintRows
        title="Atributos e perícias"
        heads={["Atributo", "Perícias"]}
        rows={ATTRIBUTE_KEYS.map((key) => [
          `${labelOf(data, key)} ${data.attributes[key]}`,
          ATTRIBUTE_SKILLS[key]
            .map((skill) => `${labelOf(data, skill)} ${data.skills[skill]}`)
            .join(" · "),
        ])}
      />
      <PrintRows
        title="Armas"
        heads={["Arma", "Perícia", "Bônus", "Dano", "Alcance", "Descrição"]}
        rows={data.weapons.map(({ name, skill, bonus, damage, range, text }) => [
          name,
          labelOf(data, skill),
          `+${bonus}`,
          `${damage}`,
          range,
          text,
        ])}
      />
      <PrintRows
        title="Talentos"
        heads={["Talento", "O que faz"]}
        rows={data.talents.map(({ name, text }) => [name, text])}
      />
      <PrintRows
        title="Equipamento"
        heads={["Nome", "Quantidade", "Ajuda em", "Descrição"]}
        rows={data.gear.map(({ name, quantity, skill, bonus, text }) => [
          name,
          `${quantity}`,
          skill ? `${labelOf(data, skill)} +${bonus}` : "",
          text,
        ])}
      />
      <PrintRows
        title={labelOf(data, "lacos")}
        heads={["Nome", "Sobre"]}
        rows={data.bonds.map(({ name, text }) => [name, text])}
      />
      <PrintRows
        title={labelOf(data, "suprimentos")}
        heads={["Nome", "Nível"]}
        rows={data.supplies.map(({ name, level }) => [name, `${level}`])}
      />
    </BlockPrint>
  );
}

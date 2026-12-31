import { BlockPrint } from "@/components/BlockPrint";
import { PrintSection, PrintTable } from "@/components/PrintParts";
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

function Rows({ title, heads, rows }: { title: string; heads: string[]; rows: string[][] }) {
  if (rows.length === 0) return null;
  return (
    <PrintSection title={title}>
      <PrintTable>
        <thead>
          <tr>
            {heads.map((head) => (
              <th key={head} scope="col">
                {head}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([first, ...cells], index) => (
            <tr key={index}>
              <th scope="row">{first}</th>
              {cells.map((cell, column) => (
                <td key={column}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </PrintTable>
    </PrintSection>
  );
}

export function SurvivalPrint({ data, ...head }: SurvivalPrintProps) {
  return (
    <BlockPrint {...head} data={data}>
      <Rows
        title="Atributos e perícias"
        heads={["Atributo", "Perícias"]}
        rows={ATTRIBUTE_KEYS.map((key) => [
          `${labelOf(data, key)} ${data.attributes[key]}`,
          ATTRIBUTE_SKILLS[key]
            .map((skill) => `${labelOf(data, skill)} ${data.skills[skill]}`)
            .join(" · "),
        ])}
      />
      <Rows
        title="Armas"
        heads={["Arma", "Perícia", "Bônus", "Dano"]}
        rows={data.weapons.map(({ name, skill, bonus, damage }) => [
          name,
          labelOf(data, skill),
          `+${bonus}`,
          `${damage}`,
        ])}
      />
      <Rows
        title={labelOf(data, "lacos")}
        heads={["Nome", "Sobre"]}
        rows={data.bonds.map(({ name, text }) => [name, text])}
      />
      <Rows
        title={labelOf(data, "suprimentos")}
        heads={["Nome", "Nível"]}
        rows={data.supplies.map(({ name, level }) => [name, `${level}`])}
      />
    </BlockPrint>
  );
}

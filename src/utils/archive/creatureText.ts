import { formatModifier } from "@/utils/dice/dice";
import { attributes, elementLabel, skills } from "@/utils/ordem/skills";
import { plainText } from "@/utils/richDoc";
import { readResourceMode, resolveAttacks } from "./creatureData";
import { creatureSkillTest, skillIsActive } from "./creatureRolls";
import { readNumber, readText } from "./entries";

export function creatureText(name: string, data: Record<string, unknown>): string {
  const stat = (label: string, key: string, unit = "") => {
    const value = readNumber(data, key);
    return value === null ? null : `${label} ${value}${unit}`;
  };
  const line = (parts: (string | null)[]) => parts.filter(Boolean).join(" · ");
  const element = elementLabel(readText(data, "elemento"));
  const pools =
    readResourceMode(data) === "pd" ? [stat("PD", "pd")] : [stat("PE", "pe"), stat("SAN", "san")];
  const trained = skills
    .filter((skill) => skillIsActive(data, skill))
    .map(
      (skill) => `${skill.label} ${formatModifier(creatureSkillTest(data, skill).modifier ?? 0)}`,
    );
  const actions = readText(data, "acoes");
  const { attacks, source } = resolveAttacks(data, actions);
  const attackLines = attacks.map(({ name: attack, bonus, damage, notes }) =>
    [`- ${attack}: ${formatModifier(bonus)}`, damage && `dano ${damage}`, notes]
      .filter(Boolean)
      .join(", "),
  );
  const fight = source === "parsed" ? plainText(actions).trim() : attackLines.join("\n");
  return [
    name,
    line([stat("VD", "vd"), element ?? null]),
    line([stat("PV", "pv"), stat("Defesa", "defesa"), stat("Deslocamento", "deslocamento", " m")]),
    line(pools),
    line(attributes.map(({ key, short }) => stat(short, key))),
    trained.length > 0 ? `Perícias: ${trained.join(", ")}` : "",
    fight ? `Ataques:\n${fight}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

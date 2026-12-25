import {
  IconBarbell,
  IconBooks,
  IconEye,
  IconHeart,
  IconRun,
  IconUser,
  type Icon,
} from "@tabler/icons-react";
import { useState } from "react";
import { PanelNote } from "@/components/PanelText";
import { SearchField } from "@/components/SearchField";
import { selectOrigin } from "@/utils/characters/draft";
import { campaignFirst } from "@/utils/ordem/catalog";
import { skills } from "@/utils/ordem/skills";
import { searchBy } from "@/utils/search";
import type { Attribute, OrdemCatalog, OriginDef } from "@/types/ordem";
import type { StepProps } from "@/screens/Wizard";
import { OptionCard, OptionList } from "@/screens/Wizard/components/OptionList";

const ATTRIBUTE_ICON: Record<Attribute, Icon> = {
  AGI: IconRun,
  FOR: IconBarbell,
  INT: IconBooks,
  PRE: IconEye,
  VIG: IconHeart,
};

const findSkill = (key: string) => skills.find((skill) => skill.key === key);

export const skillLabel = (key: string) => findSkill(key)?.label ?? key;

function trainedKeys(origin: OriginDef) {
  return origin.grants.flatMap((grant) => (grant.kind === "skill-trained" ? [grant.skill] : []));
}

function trainedLine(origin: OriginDef) {
  return trainedKeys(origin).map(skillLabel).join(" e ") || "Perícias à escolha";
}

function originIcon(origin: OriginDef) {
  const attribute = findSkill(trainedKeys(origin)[0] ?? "")?.attribute;
  return attribute ? ATTRIBUTE_ICON[attribute] : IconUser;
}

function powersOf(origin: OriginDef, catalog: OrdemCatalog) {
  return origin.grants.flatMap((grant) =>
    grant.kind === "power" ? (catalog.findPower(grant.powerId) ?? []) : [],
  );
}

export function WizardOrigin({ draft, catalog, onChange }: StepProps) {
  const [query, setQuery] = useState("");
  const shown = searchBy(campaignFirst(catalog.origins), query, [
    (origin) => origin.name,
    (origin) => trainedKeys(origin).map(skillLabel).join(" "),
  ]);

  return (
    <div className="grid grid-cols-1 gap-3">
      <SearchField
        label="Buscar origem"
        placeholder="Nome ou perícia"
        tone="desk"
        value={query}
        onChange={setQuery}
      />
      <OptionList label="Origens" columns>
        {shown.map((origin) => {
          const chosen = draft.originId === origin.id;
          const powers = powersOf(origin, catalog);
          return (
            <OptionCard
              key={origin.id}
              name={origin.name}
              source={origin.source}
              detail={trainedLine(origin)}
              note={!chosen && powers.map(({ description }) => description).join(" ")}
              icon={originIcon(origin)}
              chosen={chosen}
              onChoose={() => {
                if (!chosen) onChange(selectOrigin(draft, origin.id));
              }}
            >
              {powers.map((power) => (
                <p key={power.id}>
                  <b>{power.name}.</b> {power.description}
                </p>
              ))}
              {origin.description && <p className="text-muted">{origin.description}</p>}
            </OptionCard>
          );
        })}
      </OptionList>
      {shown.length === 0 && <PanelNote>Nada com “{query.trim()}”.</PanelNote>}
    </div>
  );
}

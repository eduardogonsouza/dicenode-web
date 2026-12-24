import { IconCheck } from "@tabler/icons-react";
import { useState } from "react";
import { Button } from "@/components/Button";
import { SearchField } from "@/components/SearchField";
import { Tag, Tags } from "@/components/Tags";
import { selectOrigin } from "@/utils/characters/draft";
import { campaignFirst, isOnlyHere, ONLY_HERE } from "@/utils/ordem/catalog";
import { skills } from "@/utils/ordem/skills";
import { plural } from "@/utils/format";
import { searchBy } from "@/utils/search";
import type { OrdemCatalog, OriginDef } from "@/types/ordem";
import type { ChoiceStepProps } from "@/screens/Wizard";
import {
  OptionList,
  WizardOptionRow,
  OptionName,
  ChosenNote,
} from "@/screens/Wizard/components/OptionList";

export const skillLabel = (key: string) => skills.find((skill) => skill.key === key)?.label ?? key;

function trainedBy(origin: OriginDef) {
  return origin.grants.flatMap((grant) =>
    grant.kind === "skill-trained" ? [skillLabel(grant.skill)] : [],
  );
}

function OriginDetail({
  origin,
  catalog,
  chosen,
  onChoose,
}: {
  origin: OriginDef;
  catalog: OrdemCatalog;
  chosen: boolean;
  onChoose: () => void;
}) {
  const powers = origin.grants.flatMap((grant) =>
    grant.kind === "power" ? (catalog.findPower(grant.powerId) ?? []) : [],
  );
  return (
    <div className="grid justify-items-start gap-2.5 px-3.5 pb-4 [&_p]:m-0 [&_p]:max-w-[62ch] [&_p]:[font:400_var(--text-md)/1.5_var(--font-sans)] [&_p]:whitespace-pre-line [&>[data-text-button]]:max-w-full [&>[data-text-button]]:whitespace-normal">
      <Tags label="Perícias treinadas" items={trainedBy(origin).map((label) => ({ label }))} />
      <p>{origin.description}</p>
      {powers.map((power) => (
        <p key={power.id}>
          <b>{power.name}.</b> {power.description}
        </p>
      ))}
      {chosen ? (
        <ChosenNote>
          <IconCheck aria-hidden="true" />
          Origem escolhida
        </ChosenNote>
      ) : (
        <Button tone="primary" onClick={onChoose}>
          <IconCheck aria-hidden="true" />
          Escolher {origin.name}
        </Button>
      )}
    </div>
  );
}

export function WizardOrigin({ draft, catalog, onChosen }: ChoiceStepProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(draft.originId);
  const shown = searchBy(campaignFirst(catalog.origins), query, [
    (origin) => origin.name,
    (origin) => trainedBy(origin).join(" "),
  ]);

  return (
    <div className="grid gap-3">
      <SearchField
        label="Buscar origem"
        placeholder="Nome ou perícia…"
        tone="desk"
        value={query}
        onChange={setQuery}
      />
      <OptionList aria-label="Origens">
        {shown.map((origin) => {
          const expanded = open === origin.id;
          const chosen = draft.originId === origin.id;
          return (
            <li key={origin.id} data-open={expanded || undefined}>
              <WizardOptionRow
                type="button"
                aria-expanded={expanded}
                aria-current={chosen || undefined}
                onClick={() => setOpen(expanded ? null : origin.id)}
              >
                <OptionName>
                  {origin.name}
                  {isOnlyHere(origin.source) && <Tag>{ONLY_HERE}</Tag>}
                  {chosen && <IconCheck aria-hidden="true" />}
                </OptionName>
                <span className="[font:400_var(--text-xs)/1.3_var(--font-sans)] text-muted">
                  {trainedBy(origin).join(" · ") || "perícias à escolha"}
                </span>
              </WizardOptionRow>
              {expanded && (
                <OriginDetail
                  origin={origin}
                  catalog={catalog}
                  chosen={chosen}
                  onChoose={() => onChosen(selectOrigin(draft, origin.id))}
                />
              )}
            </li>
          );
        })}
        {shown.length === 0 && (
          <li className="m-0 [font:400_var(--text-sm)/1.4_var(--font-sans)] text-muted p-3.5">
            Nada com “{query.trim()}”.
          </li>
        )}
      </OptionList>
      <p className="m-0 [font:400_var(--text-sm)/1.4_var(--font-sans)] text-muted">
        {plural(catalog.origins.length, "origem", "origens")} no livro
      </p>
    </div>
  );
}

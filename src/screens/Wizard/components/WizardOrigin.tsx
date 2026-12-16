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
import { CHOSEN, NOTE, OPTIONS, OPTION_LIST, OPTION_ROW, OPTION_NAME, OPTION_HINT } from "../wizardClasses";

const EMPTY = `${NOTE} p-3.5`;
const ORIGIN_DETAIL =
  "grid justify-items-start gap-2.5 px-3.5 pb-4 [&_p]:m-0 [&_p]:max-w-[62ch] [&_p]:[font:400_var(--text-md)/1.5_var(--font-sans)] [&_p]:whitespace-pre-line [&>[data-text-button]]:max-w-full [&>[data-text-button]]:whitespace-normal";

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
    <div className={ORIGIN_DETAIL}>
      <Tags label="Perícias treinadas" items={trainedBy(origin).map((label) => ({ label }))} />
      <p>{origin.description}</p>
      {powers.map((power) => (
        <p key={power.id}>
          <b>{power.name}.</b> {power.description}
        </p>
      ))}
      {chosen ? (
        <p className={CHOSEN}>
          <IconCheck aria-hidden="true" />
          Origem escolhida
        </p>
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
    <div className={OPTIONS}>
      <SearchField
        label="Buscar origem"
        placeholder="Nome ou perícia…"
        tone="desk"
        value={query}
        onChange={setQuery}
      />
      <ul className={OPTION_LIST} aria-label="Origens">
        {shown.map((origin) => {
          const expanded = open === origin.id;
          const chosen = draft.originId === origin.id;
          return (
            <li key={origin.id} data-open={expanded || undefined}>
              <button
                type="button"
                className={OPTION_ROW}
                aria-expanded={expanded}
                aria-current={chosen || undefined}
                onClick={() => setOpen(expanded ? null : origin.id)}
              >
                <span className={OPTION_NAME}>
                  {origin.name}
                  {isOnlyHere(origin.source) && <Tag>{ONLY_HERE}</Tag>}
                  {chosen && <IconCheck aria-hidden="true" />}
                </span>
                <span className={OPTION_HINT}>
                  {trainedBy(origin).join(" · ") || "perícias à escolha"}
                </span>
              </button>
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
        {shown.length === 0 && <li className={EMPTY}>Nada com “{query.trim()}”.</li>}
      </ul>
      <p className={NOTE}>
        {plural(catalog.origins.length, "origem", "origens")} no livro
      </p>
    </div>
  );
}

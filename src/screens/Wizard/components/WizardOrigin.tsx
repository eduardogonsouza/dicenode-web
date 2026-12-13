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
import styles from "@/styles/characters.module.scss";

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
    <div className={styles.wizardOriginDetail}>
      <Tags label="Perícias treinadas" items={trainedBy(origin).map((label) => ({ label }))} />
      <p>{origin.description}</p>
      {powers.map((power) => (
        <p key={power.id}>
          <b>{power.name}.</b> {power.description}
        </p>
      ))}
      {chosen ? (
        <p className={styles.wizardChosen}>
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
    <div className={styles.wizardOrigins}>
      <SearchField
        label="Buscar origem"
        placeholder="Nome ou perícia…"
        tone="desk"
        value={query}
        onChange={setQuery}
      />
      <ul className={styles.wizardOriginList} aria-label="Origens">
        {shown.map((origin) => {
          const expanded = open === origin.id;
          const chosen = draft.originId === origin.id;
          return (
            <li key={origin.id} data-open={expanded || undefined}>
              <button
                type="button"
                className={styles.wizardOriginRow}
                aria-expanded={expanded}
                aria-current={chosen || undefined}
                onClick={() => setOpen(expanded ? null : origin.id)}
              >
                <span className={styles.wizardOriginName}>
                  {origin.name}
                  {isOnlyHere(origin.source) && <Tag>{ONLY_HERE}</Tag>}
                  {chosen && <IconCheck aria-hidden="true" />}
                </span>
                <span className={styles.wizardOriginSkills}>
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
        {shown.length === 0 && <li className={styles.wizardEmpty}>Nada com “{query.trim()}”.</li>}
      </ul>
      <p className={styles.wizardCount}>
        {plural(catalog.origins.length, "origem", "origens")} no livro
      </p>
    </div>
  );
}

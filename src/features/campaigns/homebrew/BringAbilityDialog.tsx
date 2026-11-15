import { IconPlus } from "@tabler/icons-react";
import { useState } from "react";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { Choice } from "@/components/PaperControls";
import { SearchField } from "@/components/SearchField";
import { searchBy } from "@/lib/search";
import type { BringableAbility } from "./abilityBank";
import styles from "../../pages.module.scss";

type Filter = "tudo" | "classes" | "trilhas" | "homebrew";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "tudo", label: "Tudo" },
  { value: "classes", label: "Classes" },
  { value: "trilhas", label: "Trilhas" },
  { value: "homebrew", label: "Homebrew" },
];

const passes = (filter: Filter) => (ability: BringableAbility) =>
  filter === "tudo" ||
  (filter === "classes" && ability.kind === "class") ||
  (filter === "trilhas" && ability.kind === "trail") ||
  (filter === "homebrew" && ability.homebrew);

const originOf = (ability: BringableAbility) =>
  `${ability.from} · ${ability.homebrew ? "homebrew" : "livro"}`;

interface BringAbilityDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  abilities: readonly BringableAbility[];
  bankNames: readonly string[];
  target: string;
  onBring: (ability: { name: string; description: string }) => void;
}

export function BringAbilityDialog({
  open,
  onOpenChange,
  abilities,
  bankNames,
  target,
  onBring,
}: BringAbilityDialogProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("tudo");
  const [chosen, setChosen] = useState<BringableAbility | null>(null);
  const found = searchBy(abilities.filter(passes(filter)), query, [
    (ability) => ability.name,
  ]).slice(0, 40);
  const shown = chosen && found.includes(chosen) ? chosen : (found[0] ?? null);
  const inBank = (name: string) => bankNames.includes(name);
  const bring = (ability: { name: string; description: string }) => {
    onBring(ability);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Trazer uma habilidade" wide>
      <div className={styles.homebrewBring}>
        <SearchField label="Procurar habilidade" value={query} onChange={setQuery} />
        <Choice label="De onde" value={filter} options={FILTERS} onChange={setFilter} />
        <div className={styles.homebrewBringBody}>
          <ul className={styles.homebrewBringList} aria-label="Habilidades encontradas">
            {found.map((ability) => (
              <li key={`${ability.from}-${ability.name}`}>
                <button
                  type="button"
                  className={styles.homebrewBringEntry}
                  aria-pressed={ability === shown}
                  onClick={() => setChosen(ability)}
                >
                  <b>{ability.name}</b>
                  <small>{originOf(ability)}</small>
                </button>
              </li>
            ))}
            {query.trim() && (
              <li>
                <button
                  type="button"
                  className={styles.homebrewBringWrite}
                  onClick={() => bring({ name: query.trim(), description: "" })}
                >
                  <IconPlus aria-hidden="true" />
                  Escrever &quot;{query.trim()}&quot; como nova
                </button>
              </li>
            )}
          </ul>
          {shown ? (
            <article className={styles.homebrewBringPreview} aria-label={shown.name}>
              <small>{originOf(shown)}</small>
              <h3>{shown.name}</h3>
              <p>{shown.description}</p>
              {inBank(shown.name) ? (
                <p className={styles.homebrewHint}>Já está no banco.</p>
              ) : (
                <Button tone="ink" onClick={() => bring(shown)}>
                  Trazer para {target}
                </Button>
              )}
            </article>
          ) : (
            <p className={styles.homebrewBookNone}>Nada com esse nome.</p>
          )}
        </div>
      </div>
    </Dialog>
  );
}

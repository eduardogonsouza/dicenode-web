import { IconPlus } from "@tabler/icons-react";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { SearchPick } from "@/components/SearchPick";
import type { BringableAbility } from "@/utils/campaigns/homebrew/abilityBank";
import sheet from "@/styles/components.module.scss";

const SOURCES = [
  { value: "classes", label: "Classes" },
  { value: "trilhas", label: "Trilhas" },
  { value: "homebrew", label: "Homebrew" },
];

const fromSource = (ability: BringableAbility, source: string) =>
  source === "homebrew"
    ? ability.homebrew
    : ability.kind === (source === "classes" ? "class" : "trail");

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
  const inBank = (name: string) => bankNames.includes(name);
  const bring = (ability: { name: string; description: string }) => {
    onBring(ability);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Trazer uma habilidade">
      <SearchPick
        label="Procurar habilidade"
        items={abilities}
        keys={[(ability) => ability.name]}
        idOf={(ability) => `${ability.from}-${ability.name}`}
        nameOf={(ability) => ability.name}
        detailOf={originOf}
        filter={{ label: "De onde", has: fromSource, options: SOURCES }}
        limit={40}
        reading={(ability) => (
          <>
            {ability.description && <p>{ability.description}</p>}
            {inBank(ability.name) ? (
              <p className={sheet.sheetMuted}>Já está no banco.</p>
            ) : (
              <Button tone="primary" onClick={() => bring(ability)}>
                Trazer para {target}
              </Button>
            )}
          </>
        )}
        footer={(query) =>
          query && (
            <Button tone="secondary" onClick={() => bring({ name: query, description: "" })}>
              <IconPlus aria-hidden="true" />
              Escrever &quot;{query}&quot; como nova
            </Button>
          )
        }
      />
    </Dialog>
  );
}

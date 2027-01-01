import { IconPlus } from "@tabler/icons-react";
import { useState } from "react";
import { describeError } from "@/api/describeError";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { Notice } from "@/components/Notice";
import { PanelNote } from "@/components/PanelText";
import { HomebrewMark } from "@/components/Reading";
import { SearchPick } from "@/components/SearchPick";
import { SmallButton } from "@/components/SmallButton";
import { useKnownConditions } from "@/hooks/characters/useConditionEffect";
import { plainText } from "@/utils/richDoc";
import { sameText } from "@/utils/search";

const KINDS = [
  { value: "condition", label: "Condições" },
  { value: "injury", label: "Ferimentos" },
] as const;

const MAX_TYPED = 40;

interface ConditionPickProps {
  active: readonly string[];
  limit: number;
  onPick: (name: string) => void;
}

function ConditionSearch({ active, onPick }: Omit<ConditionPickProps, "limit">) {
  const { conditions, isPending, error, retry } = useKnownConditions();
  const shown = conditions.filter(({ draft }) => !draft);
  const isActive = (name: string) => active.some((known) => sameText(known, name));
  if (isPending) return <Notice tone="status">Abrindo as condições…</Notice>;
  return (
    <div className="grid gap-3 min-w-0">
      {error !== null && (
        <Notice tone="alert" onRetry={retry}>
          {describeError(error)}
        </Notice>
      )}
      <SearchPick
        label="Buscar ou escrever uma condição"
        placeholder="Procurar ou escrever…"
        items={shown}
        keys={["name"]}
        idOf={({ id }) => id}
        nameOf={({ name }) => name}
        detailOf={({ homebrew }) => homebrew && <HomebrewMark campaignName={undefined} />}
        filter={
          shown.some(({ kind }) => kind === "injury")
            ? { label: "Tipo", has: (item, kind) => item.kind === kind, options: KINDS }
            : undefined
        }
        empty={shown.length === 0 ? "Nenhuma condição pronta. Escreva o nome da sua." : undefined}
        reading={({ name, description }) => (
          <>
            <Button tone="primary" disabled={isActive(name)} onClick={() => onPick(name)}>
              Pôr {name} no token
            </Button>
            {isActive(name) && <PanelNote>O token já tem essa condição.</PanelNote>}
            {description && <p>{plainText(description)}</p>}
          </>
        )}
        footer={(query) => {
          const typed = query.slice(0, MAX_TYPED).trim();
          const known = isActive(typed) || shown.some(({ name }) => sameText(name, typed));
          return (
            typed &&
            !known && (
              <Button className="justify-self-start wrap-anywhere" onClick={() => onPick(typed)}>
                Pôr “{typed}”
              </Button>
            )
          );
        }}
      />
    </div>
  );
}

export function ConditionPick({ active, limit, onPick }: ConditionPickProps) {
  const [open, setOpen] = useState(false);
  if (active.length >= limit) return <PanelNote>O token guarda até {limit} condições.</PanelNote>;
  return (
    <>
      <SmallButton onClick={() => setOpen(true)}>
        <IconPlus aria-hidden="true" />
        Pôr condição
      </SmallButton>
      <Dialog open={open} onOpenChange={setOpen} title="Pôr condição">
        <ConditionSearch
          active={active}
          onPick={(name) => {
            onPick(name);
            setOpen(false);
          }}
        />
      </Dialog>
    </>
  );
}

import { IconPlus } from "@tabler/icons-react";
import { createContext, use, useState, type ReactNode } from "react";
import { Button } from "@/components/Button";
import { HomebrewPanel, type HomebrewStart } from "@/features/campaigns/homebrew/HomebrewPanel";
import type { Campaign } from "@/types/campaigns";
import type { HomebrewKind } from "@/types/homebrew";
import styles from "./characters.module.scss";

type CreateHomebrew = (kind: HomebrewKind, name: string) => void;

const HomebrewCreatorContext = createContext<CreateHomebrew | null>(null);

const KIND_NAME: Record<HomebrewKind, string> = {
  weapon: "arma",
  item: "item",
  power: "poder",
  ritual: "ritual",
};

export function HomebrewCreatorProvider({
  campaign,
  children,
}: {
  campaign: Campaign | null;
  children: ReactNode;
}) {
  const [start, setStart] = useState<HomebrewStart | null>(null);
  const master = campaign?.role === "master" ? campaign : null;
  const create: CreateHomebrew | null = master
    ? (kind, name) => setStart({ kind, values: { name } })
    : null;
  return (
    <HomebrewCreatorContext value={create}>
      {children}
      {master && (
        <HomebrewPanel campaignId={master.id} start={start} onClose={() => setStart(null)} />
      )}
    </HomebrewCreatorContext>
  );
}

function CreateMissing({
  kind,
  query,
  create,
}: {
  kind: HomebrewKind;
  query: string;
  create: CreateHomebrew;
}) {
  return (
    <div className={styles.traitsDrawerMissing}>
      <p className={styles.traitsDrawerHint}>Nada com esse nome no catálogo nem no homebrew.</p>
      <Button tone="ink" onClick={() => create(kind, query)}>
        <IconPlus aria-hidden="true" />
        Criar &apos;{query}&apos; como {KIND_NAME[kind]} desta campanha
      </Button>
    </div>
  );
}

export function useMissingHomebrew(kind: HomebrewKind) {
  const create = use(HomebrewCreatorContext);
  return create
    ? (query: string) => <CreateMissing kind={kind} query={query} create={create} />
    : undefined;
}

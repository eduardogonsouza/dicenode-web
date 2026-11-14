import { IconPlus } from "@tabler/icons-react";
import { useState } from "react";
import { Button } from "@/components/Button";
import { ConfirmDialog } from "@/components/Dialog";
import { EmptyState } from "@/components/EmptyState";
import { Choice } from "@/components/PaperControls";
import { CreateDialog, type CreatedValues } from "@/features/characters/CreateDialog";
import { EntryList } from "@/features/characters/EntryCard";
import {
  ItemEntry,
  PowerEntry,
  RitualEntry,
  ritualOf,
  WeaponEntry,
} from "@/features/characters/SheetPickers";
import { buildOrdemCatalog } from "@/features/ordem/catalog";
import { describeError } from "@/lib/api/describeError";
import type { Campaign } from "@/types/campaigns";
import type { HomebrewKind } from "@/types/homebrew";
import type { CatalogEntry } from "@/types/ordem";
import { homebrewData, homebrewValues } from "../homebrew/homebrew";
import { HOMEBREW_VARIANTS, variantsForKind } from "../homebrew/homebrewForms";
import { useHomebrew, useHomebrewActions } from "../homebrew/queries";
import sheet from "@/components/components.module.scss";
import styles from "../../pages.module.scss";

type Shown = "all" | HomebrewKind;

const SHOWN_OPTIONS: { value: Shown; label: string }[] = [
  { value: "all", label: "Tudo" },
  { value: "weapon", label: "Armas" },
  { value: "item", label: "Itens" },
  { value: "power", label: "Poderes" },
  { value: "ritual", label: "Rituais" },
];

const isHomebrewKind = (kind: string): kind is HomebrewKind =>
  kind === "weapon" || kind === "item" || kind === "power" || kind === "ritual";

export function HomebrewPart({ campaign }: { campaign: Campaign }) {
  const isMaster = campaign.role === "master";
  const homebrew = useHomebrew(campaign.id);
  const actions = useHomebrewActions(campaign.id);
  const [shown, setShown] = useState<Shown>("all");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<CatalogEntry | null>(null);
  const [removing, setRemoving] = useState<CatalogEntry | null>(null);
  const entries = homebrew.data ?? [];
  const catalog = buildOrdemCatalog(entries);
  const bySlug = new Map(entries.map((entry) => [entry.slug, entry]));
  const visible = (kind: HomebrewKind) => shown === "all" || shown === kind;

  const manage = (id: string) => {
    const entry = bySlug.get(id);
    return isMaster && entry
      ? { onEdit: () => setEditing(entry), onRemove: () => setRemoving(entry) }
      : {};
  };
  const save = (values: CreatedValues) => {
    if (!editing) return;
    const { name, data } = homebrewData(values);
    actions.update.mutate({ id: editing.id, draft: { name, data } });
  };
  const failure = [actions.create, actions.update, actions.remove].find((action) => action.isError);

  return (
    <section className={styles.campaignsPartBody} aria-label="Homebrew da campanha">
      <div className={styles.campaignsBestiaryBar}>
        <p className={sheet.sheetMuted}>
          {isMaster
            ? "Armas, itens, poderes e rituais só desta campanha. Os agentes daqui pegam pelas gavetas da ficha."
            : "Armas, itens, poderes e rituais que o mestre criou para esta campanha. Pegue pelas gavetas da sua ficha."}
        </p>
        {isMaster && (
          <Button tone="ink" onClick={() => setCreating(true)}>
            <IconPlus aria-hidden="true" />
            Criar homebrew
          </Button>
        )}
      </div>
      {homebrew.isPending && <p className={sheet.sheetMuted}>Buscando o homebrew…</p>}
      {homebrew.isError && (
        <p className={sheet.sheetError} role="alert">
          {describeError(homebrew.error)}
        </p>
      )}
      {failure?.isError && (
        <p className={sheet.sheetError} role="alert">
          {describeError(failure.error)}
        </p>
      )}
      {homebrew.isSuccess && entries.length === 0 ? (
        <EmptyState title="Nenhum homebrew ainda">
          {isMaster
            ? "Crie uma arma, um item, um poder ou um ritual que só existe nesta campanha."
            : "Quando o mestre criar, aparece aqui e nas gavetas da sua ficha."}
        </EmptyState>
      ) : (
        <>
          <Choice label="Mostrar" value={shown} options={SHOWN_OPTIONS} onChange={setShown} />
          <EntryList label="Homebrew">
            {visible("weapon") &&
              catalog.weapons.map((weapon) => (
                <li key={weapon.id}>
                  <WeaponEntry weapon={weapon} {...manage(weapon.id)} />
                </li>
              ))}
            {visible("item") &&
              catalog.items.map((item) => (
                <li key={item.id}>
                  <ItemEntry item={item} {...manage(item.id)} />
                </li>
              ))}
            {visible("power") &&
              catalog.powers.map((power) => (
                <li key={power.id}>
                  <PowerEntry power={power} {...manage(power.id)} />
                </li>
              ))}
            {visible("ritual") &&
              catalog.rituals.map((ritual) => (
                <li key={ritual.id}>
                  <RitualEntry ritual={ritualOf(ritual)} {...manage(ritual.id)} />
                </li>
              ))}
          </EntryList>
        </>
      )}
      <CreateDialog
        open={creating}
        onOpenChange={setCreating}
        title="Criar homebrew"
        variants={HOMEBREW_VARIANTS}
        onCreate={(values) => actions.create.mutate(homebrewData(values))}
      />
      <CreateDialog
        key={editing?.id}
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        title="Editar homebrew"
        submitLabel="Salvar"
        variants={editing && isHomebrewKind(editing.kind) ? variantsForKind(editing.kind) : []}
        values={editing ? homebrewValues(editing) : undefined}
        onCreate={save}
      />
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={`Apagar ${removing?.name ?? ""}?`}
        description="Some da campanha e das gavetas. As fichas que já pegaram continuam com o nome e o texto."
        confirmLabel="Apagar"
        pending={actions.remove.isPending}
        error={actions.remove.isError ? describeError(actions.remove.error) : null}
        onConfirm={() =>
          removing && actions.remove.mutate(removing.id, { onSuccess: () => setRemoving(null) })
        }
      />
    </section>
  );
}

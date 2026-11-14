import { IconBox, IconFolderDown, IconPlus, IconSkull } from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { EmptyState } from "@/components/EmptyState";
import { SearchField } from "@/components/SearchField";
import { SplitView } from "@/components/SplitView";
import { textButtonClass } from "@/components/TextButton";
import { CreaturePage } from "@/features/archive/CreaturePage";
import { CreatureWall, entryPath } from "@/features/archive/CreatureWall";
import { buildEntries, groupEntries } from "@/features/archive/entries";
import { ObjectPage, ObjectWall, objectPath } from "@/features/archive/ObjectsView";
import { Portrait } from "@/features/archive/Portrait";
import {
  archiveKeys,
  useAssetUrls,
  useCreatures,
  useObjectItems,
  useTokenItems,
} from "@/features/archive/queries";
import { describeError } from "@/lib/api/describeError";
import { searchBy } from "@/lib/search";
import type { CampaignEntryCopy } from "@/types/archive";
import type { Campaign } from "@/types/campaigns";
import type { CampaignEntryKind } from "../bestiary/api";
import { useCampaignBestiary, useCampaignEntryActions } from "../bestiary/queries";
import sheet from "@/components/components.module.scss";
import archive from "@/features/archive/archive.module.scss";
import styles from "../../pages.module.scss";

const OBJECTS = "objetos";

function readRest(rest: string): { kind: CampaignEntryKind; key: string | null } {
  if (rest === OBJECTS || rest.startsWith(`${OBJECTS}/`)) {
    return { kind: "objects", key: rest.slice(OBJECTS.length + 1) || null };
  }
  return { kind: "creatures", key: rest ? decodeURIComponent(rest) : null };
}

interface LinkedEntryProps {
  name: string;
  art: ReactNode;
  meta: string;
  collectionPath: string;
  pending: boolean;
  onDetach: () => void;
  onUnlink: () => void;
}

function LinkedEntry({
  name,
  art,
  meta,
  collectionPath,
  pending,
  onDetach,
  onUnlink,
}: LinkedEntryProps) {
  return (
    <article className={archive.archivePage} aria-label={`Página de ${name}`}>
      <div className={archive.archivePortraitPlate}>{art}</div>
      <h3 className={styles.campaignsLinkedName}>{name}</h3>
      <p className={sheet.sheetMuted}>
        {meta} · da sua coleção. Mudanças feitas na coleção aparecem aqui também.
      </p>
      <div className={sheet.sheetInlineActions}>
        <Button tone="ink" disabled={pending} onClick={onDetach}>
          Editar só nesta campanha
        </Button>
        <Button tone="outline" disabled={pending} onClick={onUnlink}>
          Tirar da campanha
        </Button>
        <Link to={collectionPath} className={textButtonClass()}>
          Abrir na coleção
        </Link>
      </div>
    </article>
  );
}

interface BringDialogProps {
  kind: CampaignEntryKind;
  linkedIds: ReadonlySet<string>;
  open: boolean;
  pending: boolean;
  error: unknown;
  onOpenChange: (open: boolean) => void;
  onPick: (id: string) => void;
}

function BringDialog({
  kind,
  linkedIds,
  open,
  pending,
  error,
  onOpenChange,
  onPick,
}: BringDialogProps) {
  const [query, setQuery] = useState("");
  const tokens = useTokenItems(open && kind === "creatures");
  const creatures = useCreatures(open && kind === "creatures");
  const objects = useObjectItems(open && kind === "objects");
  const choices =
    kind === "creatures"
      ? buildEntries(tokens.data ?? [], creatures.data ?? []).flatMap((entry) =>
          entry.creature ? [{ id: entry.creature.id, name: entry.name }] : [],
        )
      : (objects.data ?? []).map(({ id, name }) => ({ id, name }));
  const free = searchBy(
    choices.filter(({ id }) => !linkedIds.has(id)),
    query,
    ["name"],
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Trazer da coleção">
      <div className={sheet.sheetDialogForm}>
        <p className={sheet.sheetMuted}>
          {kind === "creatures"
            ? "Só criaturas com ficha entram na campanha. Enquanto ninguém editar aqui, ela segue a coleção."
            : "Enquanto ninguém editar aqui, o objeto segue a coleção."}
        </p>
        <SearchField label="Procurar na coleção" value={query} onChange={setQuery} />
        <ul className={styles.campaignsPickList}>
          {free.map(({ id, name }) => (
            <li key={id}>
              <Button tone="outline" disabled={pending} onClick={() => onPick(id)}>
                {name}
              </Button>
            </li>
          ))}
        </ul>
        {free.length === 0 && <p className={sheet.sheetMuted}>Nada para trazer.</p>}
        {error !== null && (
          <p className={sheet.sheetError} role="alert">
            {describeError(error)}
          </p>
        )}
      </div>
    </Dialog>
  );
}

export function BestiaryPart({ campaign, rest }: { campaign: Campaign; rest: string }) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const { kind, key } = readRest(rest);
  const bestiary = useCampaignBestiary(campaign.id);
  const actions = useCampaignEntryActions(campaign.id);
  const [bringing, setBringing] = useState(false);
  const base = `/campanhas/${campaign.id}/bestiario`;
  const creaturePath = (entryKey: string) => `${base}/${encodeURIComponent(entryKey)}`;
  const objectHere = (id: string) => `${base}/${OBJECTS}/${id}`;

  const creatures = bestiary.data?.creatures ?? [];
  const objects = bestiary.data?.objects ?? [];
  const entries = buildEntries(bestiary.data?.tokens ?? [], creatures);
  const groups = groupEntries(entries);
  const linked = new Set(
    [...creatures, ...objects].filter((item) => item.linked).map(({ id }) => id),
  );
  const urls = useAssetUrls([
    ...entries.map((entry) => entry.imageAssetId),
    ...objects.map((item) => item.imageAssetId),
  ]);

  const shownEntry =
    kind === "creatures"
      ? (entries.find((entry) => entry.key === key) ?? (key ? undefined : groups[0]?.entries[0]))
      : undefined;
  const shownObject =
    kind === "objects"
      ? (objects.find((item) => item.id === key) ?? (key ? undefined : objects[0]))
      : undefined;

  const wallPath = kind === "objects" ? `${base}/${OBJECTS}` : base;
  const openCopy = (copy: CampaignEntryCopy) => {
    if (copy.object) void navigate(objectHere(copy.object.id));
    else if (copy.token) void navigate(creaturePath(copy.token.id));
  };
  const removed = () => {
    void client.invalidateQueries({ queryKey: archiveKeys.campaign(campaign.id) });
    void navigate(wallPath);
  };
  const detach = (id: string) => actions.detach.mutate({ kind, id }, { onSuccess: openCopy });
  const unlink = (id: string) =>
    actions.unlink.mutate({ kind, id }, { onSuccess: () => void navigate(wallPath) });
  const create = () =>
    actions.create.mutate(
      { kind, name: kind === "objects" ? "Novo objeto" : "Nova criatura" },
      { onSuccess: openCopy },
    );
  const pending = actions.detach.isPending || actions.unlink.isPending;

  const detail = shownEntry ? (
    shownEntry.creature && linked.has(shownEntry.creature.id) ? (
      <LinkedEntry
        key={shownEntry.key}
        name={shownEntry.name}
        art={
          <Portrait
            name={shownEntry.name}
            url={shownEntry.imageAssetId ? urls.get(shownEntry.imageAssetId) : undefined}
            element={shownEntry.element}
            size="page"
          />
        }
        meta={shownEntry.vd !== null ? `VD ${shownEntry.vd}` : "VD —"}
        collectionPath={entryPath(shownEntry.key)}
        pending={pending}
        onDetach={() => shownEntry.creature && detach(shownEntry.creature.id)}
        onUnlink={() => shownEntry.creature && unlink(shownEntry.creature.id)}
      />
    ) : (
      <CreaturePage
        key={shownEntry.key}
        entry={shownEntry}
        imageUrl={shownEntry.imageAssetId ? urls.get(shownEntry.imageAssetId) : undefined}
        onCampaignRemoved={removed}
      />
    )
  ) : shownObject ? (
    shownObject.linked ? (
      <LinkedEntry
        key={shownObject.id}
        name={shownObject.name}
        art={
          <span className={archive.archiveObjectArt}>
            {shownObject.imageAssetId && urls.get(shownObject.imageAssetId) && (
              <img src={urls.get(shownObject.imageAssetId)} alt="" />
            )}
          </span>
        }
        meta="Objeto"
        collectionPath={objectPath(shownObject.id)}
        pending={pending}
        onDetach={() => detach(shownObject.id)}
        onUnlink={() => unlink(shownObject.id)}
      />
    ) : (
      <ObjectPage
        key={shownObject.id}
        item={shownObject}
        imageUrl={shownObject.imageAssetId ? urls.get(shownObject.imageAssetId) : undefined}
        onCampaignRemoved={removed}
      />
    )
  ) : null;

  const empty = kind === "creatures" ? entries.length === 0 : objects.length === 0;

  return (
    <section className={styles.campaignsPartBody} aria-label="Bestiário da campanha">
      <div className={styles.campaignsBestiaryBar}>
        <nav className={styles.campaignsKinds} aria-label="O que mostrar">
          <Link
            to={base}
            className={styles.campaignsPart}
            aria-current={kind === "creatures" ? "page" : undefined}
            preventScrollReset
          >
            <IconSkull aria-hidden="true" />
            Criaturas e tokens
          </Link>
          <Link
            to={`${base}/${OBJECTS}`}
            className={styles.campaignsPart}
            aria-current={kind === "objects" ? "page" : undefined}
            preventScrollReset
          >
            <IconBox aria-hidden="true" />
            Objetos
          </Link>
        </nav>
        <div className={sheet.sheetInlineActions}>
          <Button tone="outline" onClick={() => setBringing(true)}>
            <IconFolderDown aria-hidden="true" />
            Trazer da coleção
          </Button>
          <Button tone="ink" disabled={actions.create.isPending} onClick={create}>
            <IconPlus aria-hidden="true" />
            {kind === "objects" ? "Novo objeto" : "Nova criatura"}
          </Button>
        </div>
      </div>
      {bestiary.isPending && <p className={sheet.sheetMuted}>Abrindo o bestiário da campanha…</p>}
      {bestiary.isError && (
        <p className={sheet.sheetError} role="alert">
          {describeError(bestiary.error)}
        </p>
      )}
      {[actions.detach, actions.unlink, actions.create].map(
        (action, index) =>
          action.isError && (
            <p key={index} className={sheet.sheetError} role="alert">
              {describeError(action.error)}
            </p>
          ),
      )}
      {bestiary.isSuccess && empty ? (
        <EmptyState
          title={
            kind === "creatures"
              ? "Nenhuma criatura nesta campanha"
              : "Nenhum objeto nesta campanha"
          }
        >
          Traga da sua coleção ou crie aqui. O que é criado aqui fica só nesta campanha.
        </EmptyState>
      ) : (
        bestiary.isSuccess && (
          <SplitView
            layout="wall"
            tone="paper"
            open={key !== null}
            back={{ to: wallPath, label: "Mural" }}
            list={
              kind === "creatures" ? (
                <CreatureWall
                  groups={groups}
                  selectedKey={shownEntry?.key ?? null}
                  urls={urls}
                  pathOf={creaturePath}
                />
              ) : (
                <ObjectWall
                  items={objects}
                  selectedId={shownObject?.id ?? null}
                  urls={urls}
                  pathOf={objectHere}
                />
              )
            }
            detail={detail}
          />
        )
      )}
      <BringDialog
        kind={kind}
        linkedIds={linked}
        open={bringing}
        pending={actions.link.isPending}
        error={actions.link.isError ? actions.link.error : null}
        onOpenChange={setBringing}
        onPick={(id) => actions.link.mutate({ kind, id }, { onSuccess: () => setBringing(false) })}
      />
    </section>
  );
}

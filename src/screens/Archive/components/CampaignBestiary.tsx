import { IconBox, IconFolderDown, IconPlus, IconSkull } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { EmptyState } from "@/components/EmptyState";
import { Notice } from "@/components/Notice";
import { SearchPick } from "@/components/SearchPick";
import { SplitView } from "@/components/SplitView";
import { textButtonClass } from "@/components/TextButton";
import { CreaturePage } from "./CreaturePage";
import { CreatureReading } from "./CreatureReading";
import { PlaceOnTable } from "./PlaceOnTable";
import { CreatureWall } from "./CreatureWall";
import { entryPath } from "@/utils/archive/entries";
import { buildEntries } from "@/utils/archive/entries";
import { ObjectPage, ObjectWall, objectPath } from "./ObjectsView";
import { Portrait } from "./Portrait";
import {
  useAssetUrls,
  useCreatures,
  useObjectItems,
  useThumbnailUrls,
  useTokenItems,
} from "@/hooks/archive/queries";
import { describeError } from "@/api/describeError";
import type { ArchiveGroup, CampaignEntryCopy } from "@/types/archive";
import type { BrowseView } from "@/types/browse";
import type { Campaign } from "@/types/campaigns";
import type { CampaignEntryKind } from "@/api/campaignBestiary";
import { useCampaignBestiary, useCampaignEntryActions } from "@/hooks/campaigns/bestiary/queries";
import { withCampaign } from "@/utils/campaigns/scope";
import { PanelNote, PanelError } from "@/components/PanelText";
import { ArchivePortraitPlate } from "@/components/ArchiveParts";

interface CampaignBestiaryProps {
  campaign: Campaign;
  view: "creatures" | "objects";
  entryKey: string | null;
  cardView: BrowseView;
  groups: ArchiveGroup[];
  resultLine: ReactNode;
  renderHeader: (actions: ReactNode) => ReactNode;
}

interface LinkedEntryProps {
  name: string;
  art: ReactNode;
  meta: string;
  collectionPath: string;
  pending: boolean;
  onDetach: () => void;
  onUnlink: () => void;
  place?: ReactNode;
  children?: ReactNode;
}

function LinkedEntry({
  name,
  art,
  meta,
  collectionPath,
  pending,
  onDetach,
  onUnlink,
  place,
  children,
}: LinkedEntryProps) {
  return (
    <article
      className="rounded-lg relative grid [flex:1_0_auto] content-start gap-1 p-[24px_28px_26px] text-text bg-surface [box-shadow:var(--shadow-md)]"
      aria-label={`Página de ${name}`}
    >
      <ArchivePortraitPlate>{art}</ArchivePortraitPlate>
      <h3 className="m-[13px_0_0] [font:800_var(--text-pool)/1.2_var(--font-sans)] text-text">
        {name}
      </h3>
      <PanelNote>
        {meta} · do seu bestiário. Mudanças feitas no seu bestiário aparecem aqui também.
      </PanelNote>
      <div className="flex flex-wrap items-center gap-[8px_18px] my-2">
        {place}
        <Button tone={place ? "secondary" : "primary"} disabled={pending} onClick={onDetach}>
          Editar só nesta campanha
        </Button>
        <Button tone="secondary" disabled={pending} onClick={onUnlink}>
          Tirar da campanha
        </Button>
        <Link to={collectionPath} className={textButtonClass()}>
          Abrir no seu bestiário
        </Link>
      </div>
      {children}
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
  const tokens = useTokenItems(open && kind === "creatures");
  const creatures = useCreatures(open && kind === "creatures");
  const objects = useObjectItems(open && kind === "objects");
  const choices =
    kind === "creatures"
      ? buildEntries(tokens.data ?? [], creatures.data ?? []).flatMap((entry) =>
          entry.creature ? [{ id: entry.creature.id, name: entry.name }] : [],
        )
      : (objects.data ?? []).map(({ id, name }) => ({ id, name }));
  const free = choices.filter(({ id }) => !linkedIds.has(id));

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Trazer do seu bestiário">
      <div className="grid gap-[13px]">
        <PanelNote>
          {kind === "creatures"
            ? "Só criaturas com ficha entram na campanha. Enquanto ninguém editar aqui, ela segue o seu bestiário."
            : "Enquanto ninguém editar aqui, o objeto segue o seu bestiário."}
        </PanelNote>
        <SearchPick
          label="Procurar no seu bestiário"
          items={free}
          keys={["name"]}
          idOf={(choice) => choice.id}
          nameOf={(choice) => choice.name}
          empty="Nada para trazer."
          reading={(choice) => (
            <Button tone="primary" disabled={pending} onClick={() => onPick(choice.id)}>
              Trazer {choice.name}
            </Button>
          )}
        />
        {error !== null && <PanelError role="alert">{describeError(error)}</PanelError>}
      </div>
    </Dialog>
  );
}

export function CampaignBestiary({
  campaign,
  view,
  entryKey: key,
  cardView,
  groups,
  resultLine,
  renderHeader,
}: CampaignBestiaryProps) {
  const navigate = useNavigate();
  const kind: CampaignEntryKind = view;
  const bestiary = useCampaignBestiary(campaign.id);
  const actions = useCampaignEntryActions(campaign.id);
  const [bringing, setBringing] = useState(false);
  const scoped = (path: string) => withCampaign(path, campaign.id);
  const creaturePath = (entryKey: string) => scoped(entryPath(entryKey));
  const objectHere = (id: string) => scoped(objectPath(id));

  const creatures = bestiary.data?.creatures ?? [];
  const objects = bestiary.data?.objects ?? [];
  const entries = buildEntries(bestiary.data?.tokens ?? [], creatures);
  const linked = new Set(
    [...creatures, ...objects].filter((item) => item.linked).map(({ id }) => id),
  );
  const imageIds = [
    ...entries.map((entry) => entry.imageAssetId),
    ...objects.map((item) => item.imageAssetId),
  ];
  const urls = useAssetUrls(imageIds);
  const thumbnails = useThumbnailUrls(imageIds);

  const shownEntry =
    kind === "creatures"
      ? (entries.find((entry) => entry.key === key) ?? (key ? undefined : groups[0]?.entries[0]))
      : undefined;
  const shownObject =
    kind === "objects"
      ? (objects.find((item) => item.id === key) ?? (key ? undefined : objects[0]))
      : undefined;

  const wallPath = scoped(kind === "objects" ? "/arquivo/objetos" : "/arquivo");
  const openCopy = (copy: CampaignEntryCopy) => {
    if (copy.object) void navigate(objectHere(copy.object.id));
    else if (copy.token)
      void navigate(creaturePath(copy.token.id), { state: { justCreated: true } });
  };
  const removed = () => void navigate(wallPath);
  const detach = (id: string) => actions.detach.mutate({ kind, id }, { onSuccess: openCopy });
  const unlink = (id: string) =>
    actions.unlink.mutate({ kind, id }, { onSuccess: () => void navigate(wallPath) });
  const create = () =>
    actions.create.mutate(
      { kind, name: kind === "objects" ? "Novo objeto" : "Nova criatura" },
      { onSuccess: openCopy },
    );
  const pending = actions.detach.isPending || actions.unlink.isPending;
  const tables = campaign.tabletopId ? [campaign] : [];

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
        meta="Criatura"
        place={
          shownEntry.token &&
          tables.length > 0 && <PlaceOnTable tokenId={shownEntry.token.id} tables={tables} />
        }
        collectionPath={entryPath(shownEntry.key)}
        pending={pending}
        onDetach={() => shownEntry.creature && detach(shownEntry.creature.id)}
        onUnlink={() => shownEntry.creature && unlink(shownEntry.creature.id)}
      >
        <CreatureReading data={shownEntry.creature.data} notes={shownEntry.creature.notes ?? ""} />
      </LinkedEntry>
    ) : (
      <CreaturePage
        key={shownEntry.key}
        entry={shownEntry}
        imageUrl={shownEntry.imageAssetId ? urls.get(shownEntry.imageAssetId) : undefined}
        onCampaignRemoved={removed}
        masterCampaignId={campaign.id}
        tables={tables}
      />
    )
  ) : shownObject ? (
    shownObject.linked ? (
      <LinkedEntry
        key={shownObject.id}
        name={shownObject.name}
        art={
          <span className="grid place-items-center h-24 bg-bg [&_img]:max-w-[90%] [&_img]:max-h-21.5 [&_img]:object-contain">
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
    <>
      {renderHeader(
        <>
          <Button tone="primary" disabled={actions.create.isPending} onClick={create}>
            <IconPlus aria-hidden="true" />
            {kind === "objects" ? "Criar objeto para a campanha" : "Criar criatura para a campanha"}
          </Button>
          <Button onClick={() => setBringing(true)}>
            <IconFolderDown aria-hidden="true" />
            Trazer do seu bestiário
          </Button>
        </>,
      )}
      <section className="flex flex-col gap-4.5" aria-label="Bestiário da campanha">
        {bestiary.isPending && <Notice tone="status">Abrindo o bestiário da campanha…</Notice>}
        {bestiary.isError && (
          <Notice tone="alert" onRetry={() => void bestiary.refetch()}>
            {describeError(bestiary.error)}
          </Notice>
        )}
        {[actions.detach, actions.unlink, actions.create].map(
          (action, index) =>
            action.isError && (
              <Notice key={index} tone="alert">
                {describeError(action.error)}
              </Notice>
            ),
        )}
        {bestiary.isSuccess && empty ? (
          <EmptyState
            icon={kind === "creatures" ? IconSkull : IconBox}
            title={
              kind === "creatures"
                ? "Nenhuma criatura nesta campanha"
                : "Nenhum objeto nesta campanha"
            }
          >
            Traga do seu bestiário ou crie aqui. O que é criado aqui fica só nesta campanha.
          </EmptyState>
        ) : (
          bestiary.isSuccess && (
            <SplitView
              layout="wall"
              open={key !== null}
              back={{ to: wallPath, label: "Criaturas" }}
              list={
                kind === "creatures" ? (
                  <>
                    {resultLine}
                    <CreatureWall
                      groups={groups}
                      selectedKey={shownEntry?.key ?? null}
                      urls={thumbnails}
                      pathOf={creaturePath}
                      view={cardView}
                      badgeOf={(entry) =>
                        entry.creature && linked.has(entry.creature.id)
                          ? undefined
                          : "Só nesta campanha"
                      }
                    />
                  </>
                ) : (
                  <ObjectWall
                    items={objects}
                    selectedId={shownObject?.id ?? null}
                    urls={thumbnails}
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
          onPick={(id) =>
            actions.link.mutate({ kind, id }, { onSuccess: () => setBringing(false) })
          }
        />
      </section>
    </>
  );
}

import { useSession } from "@/utils/session/store";
import {
  IconBox,
  IconPlus,
  IconPointer,
  IconSearchOff,
  IconSkull,
  IconUpload,
} from "@tabler/icons-react";
import { useRef, useState, type ReactNode } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { Range } from "@/components/PaperControls";
import { MAX_THREAT, THREAT_STEPS, withinThreat } from "@/utils/archive/threat";
import { Button } from "@/components/Button";
import { BrowseFilters } from "@/components/BrowseFilters";
import { BrowseTools } from "@/components/BrowseTools";
import { FilterPopover } from "@/components/FilterPopover";
import { ResultLine } from "@/components/ResultLine";
import { EmptyState } from "@/components/EmptyState";
import { Notice } from "@/components/Notice";
import { PageHeader } from "@/components/PageHeader";
import { PageTabs } from "@/components/PageTabs";
import { SearchField } from "@/components/SearchField";
import { SplitView } from "@/components/SplitView";
import {
  IMAGE_ACCEPT,
  ImageFileError,
  OBJECT_IMAGE_SIZE,
  TOKEN_IMAGE_SIZE,
} from "@/utils/tabletop/editor/imageFiles";
import { useCampaigns, useCampaignScope, useScopePending } from "@/hooks/campaigns/queries";
import { useBrowseFilters } from "@/hooks/useBrowseFilters";
import { useCampaignBestiary } from "@/hooks/campaigns/bestiary/queries";
import { useBrowseView } from "@/hooks/useBrowseView";
import { CREATURE_ORDERS, creatureFacets } from "@/utils/archive/creatureBrowse";
import { withCampaign } from "@/utils/campaigns/scope";
import { describeError } from "@/api/describeError";
import { searchBy } from "@/utils/search";
import { AssetScope } from "@/hooks/archive/assetScope";
import { masteredScope } from "@/utils/archive/bestiaryScope";
import { CampaignBestiary } from "./components/CampaignBestiary";
import { CreaturePage } from "./components/CreaturePage";
import { CreatureWall } from "./components/CreatureWall";
import { entryPath } from "@/utils/archive/entries";
import { buildEntries, groupEntries, sameNameHalves, searchEntries } from "@/utils/archive/entries";
import { useCreateCreature, useCreateObjects, useCreateTokens } from "@/hooks/archive/mutations";
import { ObjectPage, ObjectWall } from "./components/ObjectsView";
import {
  uploadImage,
  useAssetUrls,
  useCreatures,
  useObjectItems,
  useThumbnailUrls,
  useTokenItems,
} from "@/hooks/archive/queries";
import { BrowseHeader } from "@/components/BrowseParts";
interface ArchivePageProps {
  view: "creatures" | "objects";
}
const OBJECT_BASE = 100;
const THREAT_PARAM = "ate";
async function uploadAll(files: FileList, maxSize: number) {
  const uploaded: Awaited<ReturnType<typeof uploadImage>>[] = [];
  const errors: string[] = [];
  for (const file of files) {
    try {
      uploaded.push(await uploadImage(file, maxSize));
    } catch (failure) {
      errors.push(
        failure instanceof ImageFileError
          ? failure.message
          : `${file.name}: ${describeError(failure)}`,
      );
    }
  }
  return {
    uploaded,
    errors,
  };
}
export function ArchivePage({ view }: ArchivePageProps) {
  const { entryKey = null } = useParams();
  const navigate = useNavigate();
  const scope = masteredScope(useCampaignScope());
  const scopePending = useScopePending();
  const scoped = (path: string) => withCampaign(path, scope?.id ?? null);
  const searchKey = [
    "dicenode-archive-search",
    useSession()?.profile.id,
    scope?.id ?? "personal",
    view,
  ].join(":");
  const [query, setQuery] = useState(() => {
    try {
      return sessionStorage.getItem(searchKey) ?? "";
    } catch {
      return "";
    }
  });
  const [cardView, setCardView] = useBrowseView("bestiary", "grid");
  const [errors, setErrors] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const tokens = useTokenItems();
  const creatures = useCreatures();
  const objects = useObjectItems();
  const createCreature = useCreateCreature();
  const createTokens = useCreateTokens();
  const createObjects = useCreateObjects();
  const campaignBestiary = useCampaignBestiary(scope?.id ?? null, Boolean(scope));
  const ownEntries = buildEntries(tokens.data ?? [], creatures.data ?? []);
  const entries = scope
    ? buildEntries(campaignBestiary.data?.tokens ?? [], campaignBestiary.data?.creatures ?? [])
    : ownEntries;
  const [params, setParams] = useSearchParams();
  const threatStep = THREAT_STEPS.findIndex((step) => String(step) === params.get(THREAT_PARAM));
  const threat = THREAT_STEPS[threatStep] ?? MAX_THREAT;
  const threatLabel = threat === MAX_THREAT ? "Qualquer VD" : `Até VD ${threat}`;
  const chooseThreat = (step: number) => {
    const next = new URLSearchParams(params);
    const top = THREAT_STEPS[step] ?? MAX_THREAT;
    if (top === MAX_THREAT) next.delete(THREAT_PARAM);
    else next.set(THREAT_PARAM, String(top));
    setParams(next, { replace: true });
  };
  const tables = (useCampaigns().data ?? []).filter(
    ({ role, tabletopId }) => role === "master" && tabletopId,
  );
  const filters = useBrowseFilters({
    all: entries,
    found: searchEntries(entries, query).filter(({ vd }) => withinThreat(vd, threat)),
    facets: creatureFacets,
    orders: CREATURE_ORDERS,
    defaultOrder: "vd",
  });
  const groups = groupEntries(filters.visible, "", filters.order);
  const shownCount = groups.reduce((total, group) => total + group.entries.length, 0);
  const objectItems = searchBy(objects.data ?? [], query, ["name"]);
  const selected =
    view === "creatures" ? ownEntries.find((entry) => entry.key === entryKey) : undefined;
  const selectedObject =
    view === "objects" ? objects.data?.find((item) => item.id === entryKey) : undefined;
  const imageIds = scope
    ? []
    : view === "creatures"
      ? ownEntries.map((entry) => entry.imageAssetId)
      : (objects.data ?? []).map((item) => item.imageAssetId);
  const urls = useAssetUrls(imageIds);
  const thumbnails = useThumbnailUrls(imageIds);
  const loading =
    view === "creatures" ? tokens.isPending || creatures.isPending : objects.isPending;
  const failure = view === "creatures" ? (tokens.error ?? creatures.error) : objects.error;
  const retry = () =>
    view === "creatures"
      ? void Promise.all([tokens.refetch(), creatures.refetch()])
      : void objects.refetch();
  const open = Boolean(selected ?? selectedObject);
  const shownEntry =
    view === "creatures" ? (selected ?? (entryKey ? undefined : groups[0]?.entries[0])) : undefined;
  const shownObject =
    view === "objects" ? (selectedObject ?? (entryKey ? undefined : objectItems[0])) : undefined;
  const importImages = async (files: FileList | null) => {
    if (!files || files.length === 0) {
      return;
    }
    setImporting(true);
    const { uploaded, errors: failed } = await uploadAll(
      files,
      view === "creatures" ? TOKEN_IMAGE_SIZE : OBJECT_IMAGE_SIZE,
    );
    try {
      if (view === "creatures") {
        await createTokens.mutateAsync(
          uploaded.map((image) => ({
            name: image.name,
            imageAssetId: image.assetId,
          })),
        );
      } else {
        await createObjects.mutateAsync(
          uploaded.map((image) => {
            const ratio = image.width / Math.max(1, image.height);
            return {
              name: image.name,
              imageAssetId: image.assetId,
              defaultWidth: ratio >= 1 ? OBJECT_BASE * ratio : OBJECT_BASE,
              defaultHeight: ratio >= 1 ? OBJECT_BASE : OBJECT_BASE / ratio,
            };
          }),
        );
      }
      setErrors(failed);
    } catch (failure) {
      setErrors([...failed, describeError(failure)]);
    } finally {
      setImporting(false);
    }
  };
  const resultLine = entries.length > 0 && (
    <ResultLine
      count={shownCount}
      noun={["criatura", "criaturas"]}
      chosen={filters.chosen}
      onRemove={filters.toggle}
    />
  );
  const createButton = (
    <Button
      tone="primary"
      disabled={createCreature.isPending}
      onClick={() =>
        createCreature.mutate(
          {
            name: "Nova criatura",
            token: null,
          },
          {
            onSuccess: ({ token }) =>
              void navigate(entryPath(token.id), { state: { justCreated: true } }),
          },
        )
      }
    >
      <IconPlus aria-hidden="true" />
      Criar criatura
    </Button>
  );
  const emptyLibrary =
    !loading &&
    !failure &&
    (view === "creatures" ? entries.length === 0 : objectItems.length === 0 && !query);
  const importButton = (tone?: "secondary") => (
    <Button tone={tone} disabled={importing} onClick={() => fileRef.current?.click()}>
      <IconUpload aria-hidden="true" />
      {importing ? "Enviando…" : view === "creatures" ? "Importar retratos" : "Importar objetos"}
    </Button>
  );
  const wall = (
    <>
      {loading && <Notice tone="status">Abrindo o bestiário…</Notice>}
      {failure && (
        <Notice tone="alert" onRetry={retry}>
          {describeError(failure)}
        </Notice>
      )}
      {!loading && !failure && view === "creatures" && resultLine}
      {!loading && !failure && view === "creatures" && groups.length === 0 && (
        <EmptyState
          icon={entries.length > 0 ? IconSearchOff : IconSkull}
          title={
            entries.length > 0 ? "Nada com essa busca ou esses filtros" : "Nenhuma criatura ainda"
          }
          actions={
            !scope &&
            entries.length === 0 && (
              <>
                {createButton}
                {importButton("secondary")}
              </>
            )
          }
        >
          {entries.length === 0 &&
            "Crie uma criatura ou importe retratos. Cada retrato vira um token, e o token pode ganhar ficha de Ordem."}
        </EmptyState>
      )}
      {!loading && !failure && view === "objects" && objectItems.length === 0 && (
        <EmptyState
          icon={query ? IconSearchOff : IconBox}
          title={query ? "Nada com esse nome" : "Nenhum objeto ainda"}
          actions={!scope && !query && importButton("secondary")}
        >
          {!query && "Importe imagens de móveis, portas e cenário para pôr nas mesas."}
        </EmptyState>
      )}
      {view === "creatures" ? (
        <CreatureWall
          groups={groups}
          selectedKey={shownEntry?.key ?? null}
          urls={thumbnails}
          view={cardView}
        />
      ) : (
        objectItems.length > 0 && (
          <ObjectWall items={objectItems} selectedId={shownObject?.id ?? null} urls={thumbnails} />
        )
      )}
    </>
  );
  const page = shownEntry ? (
    <CreaturePage
      key={shownEntry.key}
      entry={shownEntry}
      halves={sameNameHalves(ownEntries, shownEntry)}
      tables={tables}
      imageUrl={shownEntry.imageAssetId ? urls.get(shownEntry.imageAssetId) : undefined}
    />
  ) : shownObject ? (
    <ObjectPage
      key={shownObject.id}
      item={shownObject}
      imageUrl={shownObject.imageAssetId ? urls.get(shownObject.imageAssetId) : undefined}
    />
  ) : (
    <EmptyState
      icon={IconPointer}
      title={view === "creatures" ? "Escolha um retrato" : "Escolha um objeto"}
    >
      {view === "creatures"
        ? "A página da criatura abre aqui, com a ficha, os ataques para rolar e o token."
        : "A página do objeto abre aqui, com o tamanho e a camada que ele terá na mesa."}
    </EmptyState>
  );
  if (scopePending) return <Notice tone="status">Abrindo a campanha…</Notice>;
  const header = (scopeActions?: ReactNode) => (
    <PageHeader
      title="Bestiário"
      hint="Suas criaturas e objetos, prontos para pôr em qualquer mesa."
    >
      <BrowseHeader>
        <div className="flex flex-wrap gap-2 empty:hidden max-md:*:flex-auto max-md:*:justify-center">
          {scope ? (
            scopeActions
          ) : (
            <>
              {!emptyLibrary && view === "creatures" && createButton}
              {!emptyLibrary && importButton()}
              <input
                ref={fileRef}
                type="file"
                multiple
                accept={IMAGE_ACCEPT}
                className="sr-only"
                tabIndex={-1}
                aria-hidden="true"
                onChange={(event) => {
                  void importImages(event.currentTarget.files);
                  event.currentTarget.value = "";
                }}
              />
            </>
          )}
        </div>
        <BrowseTools>
          <PageTabs
            label="O que mostrar"
            tabs={[
              {
                to: scoped("/arquivo"),
                label: "Criaturas e tokens (" + shownCount + ")",
                current: view === "creatures",
                icon: IconSkull,
              },
              {
                to: scoped("/arquivo/objetos"),
                label: "Objetos (" + objectItems.length + ")",
                current: view === "objects",
                icon: IconBox,
              },
            ]}
          />
          {(!scope || view === "creatures") && (
            <div className="flex gap-2 min-w-0 [&>:first-child]:flex-1" data-browse-search="">
              <SearchField
                tone="desk"
                label="Procurar no bestiário"
                placeholder={view === "creatures" ? "Nome ou elemento…" : "Nome do objeto…"}
                value={query}
                onChange={(value) => {
                  setQuery(value);
                  try {
                    sessionStorage.setItem(searchKey, value);
                  } catch {
                    return;
                  }
                }}
              />
              {view === "creatures" && (
                <FilterPopover
                  active={filters.active}
                  results={shownCount}
                  value={cardView}
                  onChange={setCardView}
                >
                  <BrowseFilters
                    groups={filters.groups}
                    selection={filters.selection}
                    order={filters.order}
                    orders={CREATURE_ORDERS}
                    onOrder={filters.setOrder}
                    onToggle={filters.toggle}
                    onClear={filters.clear}
                  />
                </FilterPopover>
              )}
            </div>
          )}
          {view === "creatures" && (
            <div className="flex items-center gap-3 min-w-0 pr-3 max-md:basis-full [font:600_var(--text-sm)/1.3_var(--font-sans)] text-muted">
              <span className="flex-none min-w-24 tabular-nums">{threatLabel}</span>
              <Range
                label="VD máximo"
                value={threatStep < 0 ? THREAT_STEPS.length - 1 : threatStep}
                min={0}
                max={THREAT_STEPS.length - 1}
                step={1}
                valueText={threatLabel}
                onChange={chooseThreat}
              />
            </div>
          )}
        </BrowseTools>
      </BrowseHeader>
    </PageHeader>
  );
  return (
    <>
      {!scope && header()}
      {scope ? (
        <AssetScope campaignId={scope.id}>
          <CampaignBestiary
            campaign={scope}
            view={view}
            entryKey={entryKey}
            cardView={cardView}
            groups={groups}
            resultLine={resultLine}
            renderHeader={header}
          />
        </AssetScope>
      ) : (
        <div className="flex flex-col gap-4.5">
          {errors.map((error) => (
            <Notice key={error} tone="alert">
              {error}
            </Notice>
          ))}
          <SplitView
            layout="wall"
            open={open}
            back={
              view === "creatures"
                ? {
                    to: "/arquivo",
                    label: "Criaturas",
                  }
                : {
                    to: "/arquivo/objetos",
                    label: "Objetos",
                  }
            }
            list={wall}
            detail={page}
          />
        </div>
      )}
    </>
  );
}

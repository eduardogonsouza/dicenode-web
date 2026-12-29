import { useSession } from "@/utils/session/store";
import { IconBox, IconPlus, IconSearchOff, IconSkull, IconUpload } from "@tabler/icons-react";
import { useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import { Range } from "@/components/PaperControls";
import { MAX_THREAT, THREAT_STEPS, withinThreat } from "@/utils/archive/threat";
import { Button } from "@/components/Button";
import { BrowseFilters } from "@/components/BrowseFilters";
import { BrowseSearch, BrowseTools } from "@/components/BrowseTools";
import { FilterPopover } from "@/components/FilterPopover";
import { ResultLine } from "@/components/ResultLine";
import { EmptyState } from "@/components/EmptyState";
import { Notice } from "@/components/Notice";
import { PageHeader } from "@/components/PageHeader";
import { PageTabs } from "@/components/PageTabs";
import { useMediaQuery } from "@/hooks/browser";
import { FilterChips } from "@/components/FilterChips";
import { SearchField } from "@/components/SearchField";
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
import {
  ANY_ELEMENT,
  CREATURE_ORDERS,
  creatureFacets,
  ELEMENT_CHIPS,
  ELEMENT_FACET,
  TAG_FACET,
  THREAT_FACET,
} from "@/utils/archive/creatureBrowse";
import { withCampaign } from "@/utils/campaigns/scope";
import { describeError } from "@/api/describeError";
import { whenFree } from "@/api/whenFree";
import { withoutFilters } from "@/utils/catalog/facets";
import { searchBy } from "@/utils/search";
import { AssetScope } from "@/hooks/archive/assetScope";
import { masteredScope } from "@/utils/archive/bestiaryScope";
import { objectSize } from "@/utils/transfer/bestiary";
import { ArchiveJsonMenu } from "./components/ArchiveJsonMenu";
import { CampaignBestiary } from "./components/CampaignBestiary";
import { CreaturePage } from "./components/CreaturePage";
import { ArchiveSplit } from "./components/ArchiveSplit";
import { CreatureWall } from "./components/CreatureWall";
import { entryPath } from "@/utils/archive/entries";
import { buildEntries, sameNameHalves, searchEntries, sortEntries } from "@/utils/archive/entries";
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
interface ArchivePageProps {
  view: "creatures" | "objects";
}
const THREAT_PARAM = "ate";
const ANY_TAG = "";
const SHOWN_AS_CHIPS = [ELEMENT_FACET, TAG_FACET];
function savedSearch(key: string) {
  try {
    return { key, query: sessionStorage.getItem(key) ?? "" };
  } catch {
    return { key, query: "" };
  }
}
async function uploadAll(files: FileList, maxSize: number) {
  const uploaded: Awaited<ReturnType<typeof uploadImage>>[] = [];
  const errors: string[] = [];
  for (const file of files) {
    try {
      uploaded.push(await whenFree(() => uploadImage(file, maxSize)));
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
  const { state } = useLocation();
  const scope = masteredScope(useCampaignScope());
  const scopePending = useScopePending();
  const scoped = (path: string) => withCampaign(path, scope?.id ?? null);
  const searchKey = [
    "dicenode-archive-search",
    useSession()?.profile.id,
    scope?.id ?? "personal",
    view,
  ].join(":");
  const [search, setSearch] = useState(() => savedSearch(searchKey));
  const [cardView, setCardView] = useBrowseView("bestiary", "grid");
  const [errors, setErrors] = useState<string[]>([]);
  if (search.key !== searchKey) {
    setSearch(savedSearch(searchKey));
    setErrors([]);
  }
  const { query } = search;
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
  const knowsCreatures = scope
    ? campaignBestiary.isSuccess
    : tokens.isSuccess && creatures.isSuccess;
  const [params, setParams] = useSearchParams();
  const threatStep = THREAT_STEPS.findIndex((step) => String(step) === params.get(THREAT_PARAM));
  const threat = THREAT_STEPS[threatStep] ?? MAX_THREAT;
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
  const shownEntries = sortEntries(filters.visible, filters.order);
  const shownCount = shownEntries.length;
  const chosenElements = filters.selection[ELEMENT_FACET] ?? [];
  const chosenTags = filters.selection[TAG_FACET] ?? [];
  const tagChips = filters.groups.find(({ key }) => key === TAG_FACET)?.options ?? [];
  const chosenThreat = threat < MAX_THREAT ? [String(threat)] : [];
  const otherFilters = [
    ...chosenThreat.map((value) => ({ key: THREAT_PARAM, value, label: `Até VD ${value}` })),
    ...filters.chosen.filter(({ key }) => !SHOWN_AS_CHIPS.includes(key)),
  ];
  const dropFilter = (key: string, value: string) =>
    key === THREAT_PARAM ? chooseThreat(THREAT_STEPS.length - 1) : filters.toggle(key, value);
  const clearFilters = () =>
    setParams(withoutFilters(params, [THREAT_PARAM, ...creatureFacets.map(({ key }) => key)]), {
      replace: true,
    });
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
  const besideList = useMediaQuery("(min-width: 1101px)");
  const closed =
    !besideList || Boolean((state as { closed?: boolean } | null)?.closed) || entryKey !== null;
  const shownEntry =
    view === "creatures" ? (selected ?? (closed ? undefined : shownEntries[0])) : undefined;
  const shownObject =
    view === "objects" ? (selectedObject ?? (closed ? undefined : objectItems[0])) : undefined;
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
          uploaded.map((image) => ({
            name: image.name,
            imageAssetId: image.assetId,
            ...objectSize(image.width, image.height),
          })),
        );
      }
      setErrors(failed);
    } catch (failure) {
      setErrors([...failed, describeError(failure)]);
    } finally {
      setImporting(false);
    }
  };
  const resultLine = otherFilters.length > 0 && (
    <ResultLine
      count={shownCount}
      noun={["criatura", "criaturas"]}
      chosen={otherFilters}
      onRemove={dropFilter}
    />
  );
  const threatPick = (
    <div className="flex items-center gap-3 min-h-10">
      <span className="flex-none min-w-[7ch] [font:500_var(--text-md)/1.35_var(--font-sans)] text-text">
        Até <b className="font-normal [font-family:var(--font-stencil)]">{threat}</b>
      </span>
      <Range
        label="VD máximo"
        value={threatStep < 0 ? THREAT_STEPS.length - 1 : threatStep}
        min={0}
        max={THREAT_STEPS.length - 1}
        step={1}
        valueText={`Até VD ${threat}`}
        onChange={chooseThreat}
      />
    </div>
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
      {!loading && !failure && view === "creatures" && shownCount === 0 && (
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
          entries={shownEntries}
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
  ) : null;
  if (scopePending) return <Notice tone="status">Abrindo a campanha…</Notice>;
  const header = (scopeActions?: ReactNode) => (
    <PageHeader
      title="Bestiário"
      hint="Suas criaturas e objetos, prontos para pôr em qualquer mesa."
      actions={
        scope ? (
          scopeActions
        ) : (
          <>
            {!emptyLibrary && importButton()}
            {!loading && !failure && (
              <ArchiveJsonMenu
                view={view}
                campaignId={null}
                title="Bestiário"
                entries={ownEntries}
                objects={objects.data ?? []}
              />
            )}
            {!emptyLibrary && view === "creatures" && createButton}
          </>
        )
      }
    >
      {!scope && (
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
      )}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
        <PageTabs
          label="O que ver no bestiário"
          variant="group"
          tabs={[
            {
              to: scoped("/arquivo"),
              label: "Criaturas",
              icon: IconSkull,
              count: knowsCreatures ? entries.length : undefined,
              current: view === "creatures",
            },
            {
              to: scoped("/arquivo/objetos"),
              label: "Objetos",
              icon: IconBox,
              count: (scope ? campaignBestiary.data?.objects : objects.data)?.length,
              current: view === "objects",
            },
          ]}
        />
        <BrowseTools>
          {(!scope || view === "creatures") && (
            <BrowseSearch>
              <SearchField
                tone="desk"
                label="Procurar no bestiário"
                placeholder={
                  view === "creatures" ? "Nome, elemento ou comportamento" : "Nome do objeto"
                }
                value={query}
                onChange={(value) => {
                  setSearch({ key: searchKey, query: value });
                  try {
                    sessionStorage.setItem(searchKey, value);
                  } catch {
                    return;
                  }
                }}
              />
              {view === "creatures" && (
                <FilterPopover
                  active={otherFilters.length}
                  results={shownCount}
                  value={cardView}
                  onChange={setCardView}
                >
                  <BrowseFilters
                    groups={filters.groups.filter(({ key }) => !SHOWN_AS_CHIPS.includes(key))}
                    selection={{ ...filters.selection, [THREAT_PARAM]: chosenThreat }}
                    order={filters.order}
                    orders={CREATURE_ORDERS}
                    onOrder={filters.setOrder}
                    onToggle={filters.toggle}
                    onClear={clearFilters}
                    extras={{ [THREAT_FACET]: threatPick }}
                  />
                </FilterPopover>
              )}
            </BrowseSearch>
          )}
        </BrowseTools>
        {view === "creatures" && (
          <FilterChips
            label="Elemento"
            value={chosenElements.length > 1 ? null : (chosenElements[0] ?? ANY_ELEMENT)}
            options={ELEMENT_CHIPS}
            onChange={(next) => filters.choose(ELEMENT_FACET, next === ANY_ELEMENT ? null : next)}
          />
        )}
        {view === "creatures" && tagChips.length > 0 && (
          <FilterChips
            label="Etiquetas"
            value={chosenTags.length > 0 ? chosenTags : ANY_TAG}
            options={[
              { value: ANY_TAG, label: "Todas as etiquetas" },
              ...tagChips.map(({ value, label }) => ({ value, label })),
            ]}
            onChange={(next) =>
              next === ANY_TAG ? filters.choose(TAG_FACET, null) : filters.toggle(TAG_FACET, next)
            }
          />
        )}
      </div>
    </PageHeader>
  );
  return (
    <>
      {scope ? (
        <AssetScope campaignId={scope.id}>
          <CampaignBestiary
            campaign={scope}
            view={view}
            entryKey={entryKey}
            cardView={cardView}
            entries={shownEntries}
            resultLine={resultLine}
            renderHeader={header}
          />
        </AssetScope>
      ) : (
        <ArchiveSplit
          chosen={entryKey !== null}
          closePath={view === "creatures" ? "/arquivo" : "/arquivo/objetos"}
          list={
            <div>
              {header()}
              <div className="grid grid-cols-1 gap-4">
                {errors.map((error) => (
                  <Notice key={error} tone="alert">
                    {error}
                  </Notice>
                ))}
                {createCreature.isError && (
                  <Notice tone="alert">{describeError(createCreature.error)}</Notice>
                )}
                {wall}
              </div>
            </div>
          }
          detail={page}
        />
      )}
    </>
  );
}

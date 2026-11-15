import { IconBox, IconPlus, IconSkull, IconUpload } from "@tabler/icons-react";
import { useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Button } from "@/components/Button";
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
} from "@/features/tabletop/editor/imageFiles";
import { useCampaignScope, useCampaigns, useScopePending } from "@/features/campaigns/queries";
import { withCampaign } from "@/features/campaigns/scope";
import { describeError } from "@/lib/api/describeError";
import { searchBy } from "@/lib/search";
import { AssetScope } from "./assetScope";
import { COLLECTION, masteredScope, scopeOptions } from "./bestiaryScope";
import { CampaignBestiary } from "./CampaignBestiary";
import { CreaturePage } from "./CreaturePage";
import { CreatureWall, entryPath } from "./CreatureWall";
import { buildEntries, groupEntries } from "./entries";
import { useCreateCreature, useCreateObjects, useCreateTokens } from "./mutations";
import { ObjectPage, ObjectWall } from "./ObjectsView";
import { uploadImage, useAssetUrls, useCreatures, useObjectItems, useTokenItems } from "./queries";
import styles from "./archive.module.scss";
import { useAudiences } from "@/features/shell/playStyle";

interface ArchivePageProps {
  view: "creatures" | "objects";
}

const OBJECT_BASE = 100;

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
  return { uploaded, errors };
}

export function ArchivePage({ view }: ArchivePageProps) {
  const { entryKey = null } = useParams();
  const navigate = useNavigate();
  const audiences = useAudiences();
  const campaigns = useCampaigns();
  const scope = masteredScope(useCampaignScope());
  const scopePending = useScopePending();
  const scopes = scopeOptions(campaigns.data ?? []);
  const viewPath = view === "objects" ? "/arquivo/objetos" : "/arquivo";
  const scoped = (path: string) => withCampaign(path, scope?.id ?? null);
  const [query, setQuery] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const tokens = useTokenItems();
  const creatures = useCreatures();
  const objects = useObjectItems();
  const createCreature = useCreateCreature();
  const createTokens = useCreateTokens();
  const createObjects = useCreateObjects();

  const entries = buildEntries(tokens.data ?? [], creatures.data ?? []);
  const groups = groupEntries(entries, query);
  const objectItems = searchBy(objects.data ?? [], query, ["name"]);
  const selected =
    view === "creatures" ? entries.find((entry) => entry.key === entryKey) : undefined;
  const selectedObject =
    view === "objects" ? objects.data?.find((item) => item.id === entryKey) : undefined;
  const urls = useAssetUrls(
    view === "creatures"
      ? entries.map((entry) => entry.imageAssetId)
      : (objects.data ?? []).map((item) => item.imageAssetId),
  );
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
          uploaded.map((image) => ({ name: image.name, imageAssetId: image.assetId })),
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

  const wall = (
    <>
      {loading && <Notice tone="status">Abrindo o arquivo…</Notice>}
      {failure && (
        <Notice tone="alert" onRetry={retry}>
          {describeError(failure)}
        </Notice>
      )}
      {!loading && !failure && view === "creatures" && groups.length === 0 && (
        <EmptyState title={query ? "Nada com esse nome" : "O mural está vazio"}>
          {!query &&
            "Crie uma criatura ou importe retratos. Cada retrato vira um token, e o token pode ganhar ficha de Ordem."}
        </EmptyState>
      )}
      {!loading && !failure && view === "objects" && objectItems.length === 0 && (
        <EmptyState title={query ? "Nada com esse nome" : "Nenhum objeto ainda"}>
          {!query && "Importe imagens de móveis, portas e cenário para pôr nas mesas."}
        </EmptyState>
      )}
      {view === "creatures" ? (
        <CreatureWall groups={groups} selectedKey={shownEntry?.key ?? null} urls={urls} />
      ) : (
        <ObjectWall items={objectItems} selectedId={shownObject?.id ?? null} urls={urls} />
      )}
    </>
  );

  const page = shownEntry ? (
    <CreaturePage
      key={shownEntry.key}
      entry={shownEntry}
      imageUrl={shownEntry.imageAssetId ? urls.get(shownEntry.imageAssetId) : undefined}
    />
  ) : shownObject ? (
    <ObjectPage
      key={shownObject.id}
      item={shownObject}
      imageUrl={shownObject.imageAssetId ? urls.get(shownObject.imageAssetId) : undefined}
    />
  ) : (
    <EmptyState title={view === "creatures" ? "Escolha um retrato" : "Escolha um objeto"}>
      {view === "creatures"
        ? "A página da criatura abre aqui, com a ficha, os ataques para rolar e o token."
        : "A página do objeto abre aqui, com o tamanho e a camada que ele terá na mesa."}
    </EmptyState>
  );

  if (scopePending) return <Notice tone="status">Abrindo a campanha…</Notice>;

  return (
    <>
      <PageHeader
        title="Bestiário"
        hint={
          audiences.has("play") && (
            <>
              Criaturas, tokens e objetos do mestre. Personagem de um jogador?{" "}
              <Link to="/fichas">Fica em Agentes</Link>.
            </>
          )
        }
        actions={
          !scope && (
            <>
              {view === "creatures" && (
                <Button
                  tone="ink"
                  disabled={createCreature.isPending}
                  onClick={() =>
                    createCreature.mutate(
                      { name: "Nova criatura", token: null },
                      { onSuccess: ({ token }) => void navigate(entryPath(token.id)) },
                    )
                  }
                >
                  <IconPlus aria-hidden="true" />
                  Criar criatura
                </Button>
              )}
              <Button disabled={importing} onClick={() => fileRef.current?.click()}>
                <IconUpload aria-hidden="true" />
                {importing
                  ? "Enviando…"
                  : view === "creatures"
                    ? "Importar retratos"
                    : "Importar objetos"}
              </Button>
              <input
                ref={fileRef}
                type="file"
                multiple
                accept={IMAGE_ACCEPT}
                className="visually-hidden"
                tabIndex={-1}
                aria-hidden="true"
                onChange={(event) => {
                  void importImages(event.currentTarget.files);
                  event.currentTarget.value = "";
                }}
              />
            </>
          )
        }
      >
        {scopes.length > 1 && (
          <PageTabs
            label="De onde"
            tabs={scopes.map((option) => ({
              to: option.value === COLLECTION ? viewPath : withCampaign(viewPath, option.value),
              label: option.label,
              current: (scope?.id ?? COLLECTION) === option.value,
            }))}
          />
        )}
        <PageTabs
          label="O que mostrar"
          tabs={[
            {
              to: scoped("/arquivo"),
              label: "Criaturas e tokens",
              current: view === "creatures",
              icon: IconSkull,
            },
            {
              to: scoped("/arquivo/objetos"),
              label: "Objetos",
              current: view === "objects",
              icon: IconBox,
            },
          ]}
        />
        {!scope && (
          <SearchField
            className={styles.archiveSearch}
            tone="desk"
            label="Procurar no arquivo"
            placeholder={view === "creatures" ? "Nome ou elemento…" : "Nome do objeto…"}
            value={query}
            onChange={setQuery}
          />
        )}
      </PageHeader>
      {scope ? (
        <div className={styles.archive}>
          <AssetScope campaignId={scope.id}>
            <CampaignBestiary campaign={scope} view={view} entryKey={entryKey} />
          </AssetScope>
        </div>
      ) : (
        <div className={styles.archive}>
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
                ? { to: "/arquivo", label: "Mural" }
                : { to: "/arquivo/objetos", label: "Objetos" }
            }
            list={wall}
            detail={page}
          />
        </div>
      )}
    </>
  );
}

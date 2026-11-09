import { useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Button, buttonClass } from "@/components/Button";
import {
  IMAGE_ACCEPT,
  ImageFileError,
  OBJECT_IMAGE_SIZE,
  TOKEN_IMAGE_SIZE,
} from "@/features/tabletop/editor/imageFiles";
import { describeError } from "@/lib/api/describeError";
import { searchBy } from "@/lib/search";
import { CreaturePage } from "./CreaturePage";
import { CreatureWall, entryPath } from "./CreatureWall";
import { buildEntries, groupEntries } from "./entries";
import { useCreateCreature, useCreateObjects, useCreateTokens } from "./mutations";
import { ObjectPage, ObjectWall } from "./ObjectsView";
import { uploadImage, useAssetUrls, useCreatures, useObjectItems, useTokenItems } from "./queries";
import styles from "./Archive.module.css";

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

  return (
    <div className={styles.archive}>
      <header className={styles.head}>
        <h1 className={styles.title}>Arquivo</h1>
        <nav className={styles.tabs} aria-label="O que mostrar">
          <Link
            to="/arquivo"
            className={styles.tab}
            aria-current={view === "creatures" ? "page" : undefined}
          >
            Criaturas e tokens
          </Link>
          <Link
            to="/arquivo/objetos"
            className={styles.tab}
            aria-current={view === "objects" ? "page" : undefined}
          >
            Objetos
          </Link>
        </nav>
        <input
          type="search"
          className={styles.search}
          aria-label="Procurar no arquivo"
          placeholder={view === "creatures" ? "Nome ou elemento…" : "Nome do objeto…"}
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
        />
        <div className={styles.headActions}>
          {view === "creatures" && (
            <button
              type="button"
              className={buttonClass("plain")}
              disabled={createCreature.isPending}
              onClick={() =>
                createCreature.mutate(
                  { name: "Nova criatura", token: null },
                  { onSuccess: ({ token }) => void navigate(entryPath(token.id)) },
                )
              }
            >
              Nova criatura
            </button>
          )}
          <button
            type="button"
            className={buttonClass("plain")}
            disabled={importing}
            onClick={() => fileRef.current?.click()}
          >
            {importing
              ? "Enviando…"
              : view === "creatures"
                ? "Importar retratos"
                : "Importar objetos"}
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          multiple
          accept={IMAGE_ACCEPT}
          className={styles.file}
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            void importImages(event.currentTarget.files);
            event.currentTarget.value = "";
          }}
        />
      </header>

      {errors.map((error) => (
        <p key={error} className={styles.notice} role="alert">
          {error}
        </p>
      ))}

      <div className={styles.layout} data-open={open || undefined}>
        <div className={styles.wallColumn}>
          {loading && <p className={styles.notice}>Abrindo o arquivo…</p>}
          {failure && (
            <div className={styles.notice} role="alert">
              <p>{describeError(failure)}</p>
              <Button onClick={retry}>Tentar de novo</Button>
            </div>
          )}
          {!loading && !failure && view === "creatures" && groups.length === 0 && (
            <div className={styles.empty}>
              <h2>{query ? "Nada com esse nome." : "O mural está vazio."}</h2>
              {!query && (
                <p>
                  Crie uma criatura ou importe retratos. Cada retrato vira um token, e o token pode
                  ganhar ficha de Ordem.
                </p>
              )}
            </div>
          )}
          {!loading && !failure && view === "objects" && objectItems.length === 0 && (
            <div className={styles.empty}>
              <h2>{query ? "Nada com esse nome." : "Nenhum objeto ainda."}</h2>
              {!query && <p>Importe imagens de móveis, portas e cenário para pôr nas mesas.</p>}
            </div>
          )}
          {view === "creatures" ? (
            <CreatureWall groups={groups} selectedKey={shownEntry?.key ?? null} urls={urls} />
          ) : (
            <ObjectWall items={objectItems} selectedId={shownObject?.id ?? null} urls={urls} />
          )}
        </div>
        <div className={styles.pageColumn}>
          {shownEntry ? (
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
            <aside className={styles.placeholder}>
              <h2>{view === "creatures" ? "Escolha um retrato" : "Escolha um objeto"}</h2>
              <p>
                {view === "creatures"
                  ? "A página da criatura abre aqui, com a ficha, os ataques para rolar e o token."
                  : "A página do objeto abre aqui, com o tamanho e a camada que ele terá na mesa."}
              </p>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}

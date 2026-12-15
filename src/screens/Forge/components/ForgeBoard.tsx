import { IconBook2, IconEye, IconEyeOff, IconFileUpload } from "@tabler/icons-react";
import { useState } from "react";
import { Button } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { ForgeDropZone } from "@/components/ForgeDropZone";
import { ForgeThumb } from "@/components/ForgeGrid";
import { OptionsMenu } from "@/components/OptionsMenu";
import { Choice } from "@/components/PaperControls";
import { Tag } from "@/components/Tags";
import { formatBytes, kindLabel } from "@/utils/forge/files";
import { formatRelative } from "@/utils/format";
import type { ForgeDocument } from "@/types/forge";
import type { ForgeManagerState } from "./ForgePanel";
import styles from "@/styles/forge.module.scss";
import sheet from "@/styles/components.module.scss";

type Side = "shared" | "hidden";

const SIDES = {
  shared: {
    title: "Os jogadores veem",
    lead: "Aparece no botão da forja, na tela dos jogadores.",
    none: "Nada à vista. Os jogadores abrem a forja e não encontram nada.",
    drop: "Solte arquivos aqui para mostrar já",
    touchDrop: "Escolher arquivos para mostrar já",
    icon: IconEye,
  },
  hidden: {
    title: "Só você vê",
    lead: "Rascunhos e papéis guardados para depois.",
    none: "Tudo o que você tem já está com os jogadores.",
    drop: "Solte arquivos aqui para guardar escondido",
    touchDrop: "Escolher arquivos para guardar escondido",
    icon: IconEyeOff,
  },
} as const;

function BoardCard({ document, manager }: { document: ForgeDocument; manager: ForgeManagerState }) {
  const kind = kindLabel(document.kind);
  const action = document.shared ? "Esconder" : "Mostrar";
  const ActionIcon = document.shared ? IconEyeOff : IconEye;
  return (
    <li className={styles.forgeCard}>
      <button
        type="button"
        className={styles.forgeCardOpen}
        aria-label={`Abrir ${document.title}, ${kind}`}
        onClick={() => manager.setReading(document.id)}
      >
        <span className={styles.forgeCardThumb} aria-hidden="true">
          <ForgeThumb document={document} />
          <span className={styles.forgeCardKind}>
            <Tag tone="neutral">{kind}</Tag>
          </span>
        </span>
        <span
          className={`${styles.forgeCardName} max-md:[&>b]:line-clamp-2 max-md:[&>b]:whitespace-normal`}
          aria-hidden="true"
        >
          <b>{document.title}</b>
          <small>
            {document.editable ? "Feito no editor" : formatBytes(document.sizeBytes)} ·{" "}
            {formatRelative(document.createdAt)}
          </small>
        </span>
      </button>
      <div className={styles.forgeCardActions}>
        <Button
          tone={document.shared ? "ghost" : "secondary"}
          className="min-w-0 flex-1 px-2.5"
          aria-label={`${action} “${document.title}” ${document.shared ? "dos" : "aos"} jogadores`}
          disabled={manager.updatingId === document.id}
          onClick={() => manager.toggleShared(document)}
        >
          <ActionIcon aria-hidden="true" />
          {action}
        </Button>
        <OptionsMenu
          label={`Opções de ${document.title}`}
          options={manager.menuOf(document)}
          triggerClassName={sheet.iconButtonIcon}
        />
      </div>
    </li>
  );
}

function BoardSide({
  side,
  documents,
  total,
  filtered,
  manager,
  className,
}: {
  side: Side;
  documents: readonly ForgeDocument[];
  total: number;
  filtered: boolean;
  manager: ForgeManagerState;
  className?: string;
}) {
  const { title, lead, none, drop, touchDrop, icon: SideIcon } = SIDES[side];
  const headingId = `forja-${side}`;
  return (
    <section
      className={[styles.forgeSide, className].filter(Boolean).join(" ")}
      data-side={side}
      aria-labelledby={headingId}
    >
      <header className={`${styles.forgeSideHead} max-md:flex-wrap`}>
        <span className={styles.forgeSideSeal} aria-hidden="true">
          <SideIcon />
        </span>
        <div className={styles.forgeSideTitles}>
          <h2 id={headingId}>
            {title} <span className={styles.forgeSideCount}>{total}</span>
          </h2>
          <p>{lead}</p>
        </div>
        {side === "shared" && total > 0 && (
          <Button className="max-md:basis-full" onClick={() => manager.setReading(null)}>
            <IconBook2 aria-hidden="true" />
            Ver como eles
          </Button>
        )}
      </header>
      {documents.length > 0 ? (
        <ul className={`${styles.forgeCards} max-md:grid-cols-2 max-[360px]:grid-cols-1`}>
          {documents.map((document) => (
            <BoardCard key={document.id} document={document} manager={manager} />
          ))}
        </ul>
      ) : (
        <p className={styles.forgeSideNone}>{filtered ? "Nada com esse nome deste lado." : none}</p>
      )}
      <ForgeDropZone
        shape="line"
        title={drop}
        touchTitle={touchDrop}
        pending={manager.upload.pending}
        onFiles={(files) => void manager.upload.send(files, { shared: side === "shared" })}
      />
    </section>
  );
}

export function ForgeBoard({
  manager,
  visible,
}: {
  manager: ForgeManagerState;
  visible: readonly ForgeDocument[];
}) {
  const [side, setSide] = useState<Side>("shared");
  const { documents, upload } = manager;

  if (documents.length === 0) {
    return (
      <EmptyState
        icon={IconFileUpload}
        title="A forja está vazia"
        className={styles.forgeEmpty}
        actions={
          <ForgeDropZone
            shape="full"
            pending={upload.pending}
            onFiles={(files) => void upload.send(files, { shared: false })}
          />
        }
      >
        Aqui ficam os papéis da campanha: mapas, cartas, pistas, fotos e regras da casa. O que você
        manda começa escondido; você decide o que os jogadores veem e quando.
      </EmptyState>
    );
  }

  const sharedTotal = documents.filter((document) => document.shared).length;
  const filtered = visible.length !== documents.length;
  const sideProps = (key: Side) => ({
    side: key,
    documents: visible.filter((document) => document.shared === (key === "shared")),
    total: key === "shared" ? sharedTotal : documents.length - sharedTotal,
    filtered,
    manager,
    className: side === key ? undefined : "max-md:hidden",
  });

  return (
    <>
      <div className="md:hidden">
        <Choice
          label="Lado da forja"
          value={side}
          onChange={setSide}
          options={[
            { value: "shared", label: `Eles veem · ${sharedTotal}` },
            { value: "hidden", label: `Só você · ${documents.length - sharedTotal}` },
          ]}
        />
      </div>
      <div className={`${styles.forgeBoard} max-lg:grid-cols-1`}>
        <BoardSide {...sideProps("shared")} />
        <BoardSide {...sideProps("hidden")} />
      </div>
    </>
  );
}

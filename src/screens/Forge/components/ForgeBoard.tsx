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
import { FORGE_EMPTY } from "@/components/forgeClasses";
import { ICON_BUTTON_ICON } from "@/components/controlClasses";

const FORGE_CARD =
  "flex flex-col min-w-0 bg-raised border border-solid border-line rounded-md [transition:border-color_var(--duration-state)_var(--ease-out)] hover:border-line-strong";

const FORGE_CARD_OPEN = [
  "block w-full p-0 text-text text-left [background:none] border-0 [border-radius:var(--radius-md)_var(--radius-md)_0_0]",
  "cursor-pointer focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:2px]",
  "hover:[&_[data-forge-card-thumb]>:not([data-forge-card-kind])]:[filter:brightness(0.82)]",
].join(" ");

const FORGE_CARD_THUMB = [
  "relative block [aspect-ratio:4/3] overflow-hidden bg-bg [border-bottom:1px_solid_var(--line)]",
  "[border-radius:calc(var(--radius-md)_-_1px)_calc(var(--radius-md)_-_1px)_0_0] [&>:not([data-forge-card-kind])]:w-full",
  "[&>:not([data-forge-card-kind])]:h-full",
  "[&>:not([data-forge-card-kind])]:[transition:filter_var(--duration-state)_var(--ease-out)]",
].join(" ");

const FORGE_CARD_KIND =
  "absolute top-[var(--space-2)] left-[var(--space-2)] [box-shadow:var(--shadow-sm)]";

const FORGE_CARD_NAME = [
  "grid gap-0.5 p-[var(--space-2)_var(--space-3)_0] [&_b]:overflow-hidden [&_b]:[font:600_var(--text-md)/1.3_var(--font-sans)]",
  "[&_b]:text-ellipsis [&_b]:whitespace-nowrap [&_small]:overflow-hidden",
  "[&_small]:[font:500_var(--text-xs)/1.3_var(--font-sans)] [&_small]:text-muted [&_small]:text-ellipsis",
  "[&_small]:whitespace-nowrap max-md:[&>b]:line-clamp-2 max-md:[&>b]:whitespace-normal",
].join(" ");

const FORGE_CARD_ACTIONS = "flex items-center gap-[var(--space-1)] mt-auto p-[var(--space-2)]";

const FORGE_SIDE =
  "grid content-start gap-[var(--space-4)] min-w-0 p-[var(--space-4)] bg-surface border border-solid border-line rounded-lg max-md:not-data-active:hidden data-[side=hidden]:bg-bg data-[side=hidden]:[border:1px_dashed_var(--line-strong)]";

const FORGE_SIDE_HEAD =
  "flex items-start gap-[var(--space-3)] pb-[var(--space-3)] [border-bottom:1px_solid_var(--line)] max-md:flex-wrap";

const FORGE_SIDE_SEAL =
  "grid flex-none place-items-center w-10 h-10 text-text bg-raised border border-solid border-line-strong rounded-md [&_svg]:w-5 [&_svg]:h-5";

const FORGE_SIDE_TITLES = [
  "flex-1 min-w-0 [&_h2]:flex [&_h2]:items-baseline [&_h2]:gap-[var(--space-2)] [&_h2]:m-0",
  "[&_h2]:[font:700_var(--text-xl)/1.25_var(--font-sans)] [&_p]:m-[2px_0_0]",
  "[&_p]:[font:500_var(--text-sm)/1.35_var(--font-sans)] [&_p]:text-muted",
].join(" ");

const FORGE_SIDE_COUNT = "[font:400_var(--text-vital)/1_var(--font-stencil)] text-muted";

const FORGE_CARDS =
  "grid [grid-template-columns:repeat(auto-fill,minmax(168px,1fr))] gap-[var(--space-3)] m-0 p-0 list-none max-md:grid-cols-2 max-[360px]:grid-cols-1";

const FORGE_SIDE_NONE =
  "m-0 py-[var(--space-6)] px-[var(--space-3)] [font:500_var(--text-sm)/1.45_var(--font-sans)] text-muted text-center";

const FORGE_BOARD = "grid grid-cols-2 items-start gap-[var(--space-4)] max-lg:grid-cols-1";

const DOCUMENT_NAME = "min-w-0 flex-1 px-2.5";
const CLOSE_READER = "max-md:basis-full";
const MOBILE_READER = "md:hidden";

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
    <li className={FORGE_CARD}>
      <button
        type="button"
        className={FORGE_CARD_OPEN}
        aria-label={`Abrir ${document.title}, ${kind}`}
        onClick={() => manager.setReading(document.id)}
      >
        <span data-forge-card-thumb="" className={FORGE_CARD_THUMB} aria-hidden="true">
          <ForgeThumb document={document} />
          <span data-forge-card-kind="" className={FORGE_CARD_KIND}>
            <Tag tone="neutral">{kind}</Tag>
          </span>
        </span>
        <span className={FORGE_CARD_NAME} aria-hidden="true">
          <b>{document.title}</b>
          <small>
            {document.editable ? "Feito no editor" : formatBytes(document.sizeBytes)} ·{" "}
            {formatRelative(document.createdAt)}
          </small>
        </span>
      </button>
      <div className={FORGE_CARD_ACTIONS}>
        <Button
          tone={document.shared ? "ghost" : "secondary"}
          className={DOCUMENT_NAME}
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
          triggerClassName={ICON_BUTTON_ICON}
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
  active,
}: {
  side: Side;
  documents: readonly ForgeDocument[];
  total: number;
  filtered: boolean;
  manager: ForgeManagerState;
  active: boolean;
}) {
  const { title, lead, none, drop, touchDrop, icon: SideIcon } = SIDES[side];
  const headingId = `forja-${side}`;
  return (
    <section
      className={FORGE_SIDE}
      data-active={active || undefined}
      data-side={side}
      aria-labelledby={headingId}
    >
      <header className={FORGE_SIDE_HEAD}>
        <span className={FORGE_SIDE_SEAL} aria-hidden="true">
          <SideIcon />
        </span>
        <div className={FORGE_SIDE_TITLES}>
          <h2 id={headingId}>
            {title} <span className={FORGE_SIDE_COUNT}>{total}</span>
          </h2>
          <p>{lead}</p>
        </div>
        {side === "shared" && total > 0 && (
          <Button className={CLOSE_READER} onClick={() => manager.setReading(null)}>
            <IconBook2 aria-hidden="true" />
            Ver como eles
          </Button>
        )}
      </header>
      {documents.length > 0 ? (
        <ul className={FORGE_CARDS}>
          {documents.map((document) => (
            <BoardCard key={document.id} document={document} manager={manager} />
          ))}
        </ul>
      ) : (
        <p className={FORGE_SIDE_NONE}>{filtered ? "Nada com esse nome deste lado." : none}</p>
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
        className={FORGE_EMPTY}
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
    active: side === key,
  });

  return (
    <>
      <div className={MOBILE_READER}>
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
      <div className={FORGE_BOARD}>
        <BoardSide {...sideProps("shared")} />
        <BoardSide {...sideProps("hidden")} />
      </div>
    </>
  );
}

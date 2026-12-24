import { useMutation, useQuery } from "@tanstack/react-query";
import { IconCloud, IconDeviceLaptop } from "@tabler/icons-react";
import { useMemo, useState, useSyncExternalStore } from "react";
import { getSnapshot } from "@/api/cloud";
import { Button } from "@/components/Button";
import { FormMessage } from "@/components/FormMessage";
import { ScenePreview } from "@/components/ScenePreview";
import type { EditorStore } from "@/types/editor";
import type { TabletopDocument } from "@/types/tabletop";
import { resolveSnapshot } from "@/utils/cloud/assets";
import { blankTabletop } from "@/utils/cloud/opening";
import { tableChanges } from "@/utils/cloud/tableChanges";
import { activeScene } from "@/utils/tabletop/model/document";

type Side = "cloud" | "mine";

interface ConflictBannerProps {
  tabletopId: string;
  store: EditorStore;
  onTakeCloud: (revision: number) => Promise<void>;
  onKeepMine: (revision: number) => Promise<void>;
}

interface VersionCardProps {
  side: Side;
  document: TabletopDocument;
  savedAt: string;
  changes: string[];
  newest: boolean;
  selected: boolean;
  disabled: boolean;
  onPick: () => void;
}

const PLACES = {
  mine: { label: "Neste aparelho", icon: IconDeviceLaptop, confirm: "Manter a deste aparelho" },
  cloud: { label: "Na nuvem", icon: IconCloud, confirm: "Abrir a da nuvem" },
} as const satisfies Record<Side, object>;

const savedTime = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

function VersionCard({
  side,
  document,
  savedAt,
  changes,
  newest,
  selected,
  disabled,
  onPick,
}: VersionCardProps) {
  const { label, icon: Icon } = PLACES[side];
  const scene = activeScene(document);
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={selected}
      className="grid grid-cols-[minmax(0,1fr)] content-start gap-3 p-3 pb-4 text-left text-text bg-surface border border-line-strong rounded-lg cursor-pointer not-aria-pressed:hover:bg-hover-raised not-aria-pressed:hover:border-muted aria-pressed:bg-brand-soft aria-pressed:border-brand focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 disabled:cursor-default"
      onClick={onPick}
    >
      <ScenePreview
        scene={scene}
        library={document}
        className="w-full aspect-video border border-line rounded-md"
      />
      <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <strong className="inline-flex items-center gap-2 text-[length:var(--text-touch)] font-semibold [&_svg]:size-[18px]">
          <Icon aria-hidden="true" />
          {label}
        </strong>
        <time dateTime={savedAt} className="tabular-nums text-muted">
          {savedTime.format(new Date(savedAt))}
        </time>
      </span>
      <span className="text-[length:var(--text-sm)] text-muted wrap-anywhere">
        Cena aberta: {scene.name}
      </span>
      {changes.length > 0 ? (
        <ul className="grid gap-1 m-0 pl-5 list-disc text-[length:var(--text-md)] wrap-anywhere">
          {changes.map((change) => (
            <li key={change}>{change}</li>
          ))}
        </ul>
      ) : (
        <span className="text-[length:var(--text-md)] text-muted">
          Nada diferente nos tokens, na névoa, nos desenhos, nas portas ou nas cenas.
        </span>
      )}
      {newest && (
        <span className="justify-self-start py-1 px-2.5 text-[length:var(--text-xs)] font-semibold border border-line-strong rounded-full">
          Mais recente
        </span>
      )}
    </button>
  );
}

function droppedText(selected: Side | null, changes: Record<Side, string[]>) {
  if (!selected) {
    return "Escolha a versão certa para continuar.";
  }
  const dropped = changes[selected === "mine" ? "cloud" : "mine"];
  return dropped.length > 0
    ? `Sai da mesa: ${dropped.join(", ")}.`
    : "A outra versão sai da mesa e fica em Versões anteriores.";
}

export function ConflictBanner({
  tabletopId,
  store,
  onTakeCloud,
  onKeepMine,
}: ConflictBannerProps) {
  const { document: local } = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const [selected, setSelected] = useState<Side | null>(null);
  const remote = useQuery({
    queryKey: ["conflict", tabletopId],
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const version = await getSnapshot(tabletopId);
      return {
        revision: version.revision,
        updatedAt: version.snapshotUpdatedAt ?? version.updatedAt,
        document:
          version.snapshot == null
            ? blankTabletop(version.name)
            : await resolveSnapshot(version.snapshot, tabletopId),
      };
    },
  });
  const choice = useMutation({
    mutationFn: async (picked: Side) => {
      if (!remote.data) return;
      await (picked === "cloud" ? onTakeCloud : onKeepMine)(remote.data.revision);
    },
    onError: () => {
      setSelected(null);
      void remote.refetch();
    },
  });
  const busy = choice.isPending || choice.isSuccess || remote.isFetching;
  const cloud = remote.data;
  const changes = useMemo(
    () => (cloud ? tableChanges(local, cloud.document) : { mine: [], cloud: [] }),
    [local, cloud],
  );
  const cloudIsNewer = !!cloud && new Date(cloud.updatedAt) > new Date(local.updatedAt);

  return (
    <section
      className="fixed inset-0 z-6 overflow-y-auto overscroll-contain text-text bg-bg"
      aria-label="Conflito na mesa"
    >
      <div className="grid content-center grid-cols-[minmax(0,1fr)] gap-5 min-h-full max-w-[980px] mx-auto px-4 py-6 md:px-6 md:py-12">
        <div className="grid gap-2">
          <h2 className="m-0 [font:800_var(--text-2xl)/1.2_var(--font-sans)] text-balance">
            A mesa mudou em dois lugares
          </h2>
          <p className="m-0 text-[length:var(--text-touch)] text-muted text-pretty">
            Escolha por onde continuar. A outra fica guardada em Versões anteriores.
          </p>
        </div>
        {remote.isFetching && <p role="status">Conferindo a nuvem…</p>}
        {remote.isError && !remote.isFetching && (
          <Button className="justify-self-start" onClick={() => void remote.refetch()}>
            Tentar carregar a nuvem novamente
          </Button>
        )}
        {cloud && !remote.isError && (
          <>
            <div className="grid gap-3.5 md:grid-cols-2">
              <VersionCard
                side="mine"
                document={local}
                savedAt={local.updatedAt}
                changes={changes.mine}
                newest={!cloudIsNewer}
                selected={selected === "mine"}
                disabled={busy}
                onPick={() => setSelected("mine")}
              />
              <VersionCard
                side="cloud"
                document={cloud.document}
                savedAt={cloud.updatedAt}
                changes={changes.cloud}
                newest={cloudIsNewer}
                selected={selected === "cloud"}
                disabled={busy}
                onPick={() => setSelected("cloud")}
              />
            </div>
            <footer className="sticky bottom-3 flex items-center gap-3 p-3 bg-raised border border-line-strong rounded-lg shadow-md max-md:flex-col max-md:items-stretch">
              <span role="status" className="flex-1 min-w-0 text-muted wrap-anywhere">
                {droppedText(selected, changes)}
              </span>
              <Button
                tone="primary"
                disabled={busy || !selected}
                onClick={() => selected && choice.mutate(selected)}
              >
                {choice.isPending
                  ? "Aplicando…"
                  : selected
                    ? PLACES[selected].confirm
                    : "Continuar"}
              </Button>
            </footer>
          </>
        )}
        {choice.isError && (
          <FormMessage tone="error">
            Não foi possível aplicar a escolha. Confira as versões atualizadas.
          </FormMessage>
        )}
      </div>
    </section>
  );
}
